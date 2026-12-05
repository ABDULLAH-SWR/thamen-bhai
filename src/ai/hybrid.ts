import type { Match, Severity } from '../core/types';
import { cacheKey, keyMaterial, memoryCache } from './cache';
import { race, sleep, startDeadline } from './deadline';
import { isJudgeError } from './errors';
import { OUTPUT_SCHEMA, systemPrompt, userPrompt } from './prompt';
import { type AbortSignalLike, now, randomHex } from './runtime';
import type {
  Action,
  CachedJudgement,
  Degraded,
  HybridCheckOptions,
  HybridFilter,
  HybridOptions,
  Judge,
  JudgeRequest,
  JudgeResult,
  Verdict,
  VerdictCache,
} from './types';
import { cut, validateResult } from './validate';

const SEVERITY_RANK: Readonly<Record<Severity, number>> = { mild: 0, moderate: 1, severe: 2 };
const ACTIONS: readonly Action[] = ['allow', 'block', 'review'];
/** Wait before retrying a Judge that gave no Retry-After. */
const RETRY_DELAY_MS = 250;

/** The outcome of one question: an answer (fresh or from the cache), or why there is none. */
type Outcome =
  | { readonly answer: CachedJudgement; readonly cached?: true }
  | { readonly failure: Degraded };

/**
 * Layer 1 rules plus a Judge (ADR-0006). A moderate or severe Match blocks without asking
 * the Judge, and no Judge answer can undo it. Everything else, mild Matches included, goes
 * to the Judge chain within `timeoutMs`; when no Judge answers, `onJudgeError` decides.
 */
export function createHybridFilter(options: HybridOptions): HybridFilter {
  const settings = settingsOf(options);
  const judgeIds = settings.judges.map((judge) => judge.id);
  /**
   * Questions in progress, by key material. A check registers its question before its first
   * await, so identical concurrent checks always share one cache lookup and Judge run.
   */
  const inFlight = new Map<string, Promise<Outcome>>();
  const breaker = { failures: 0, openUntil: 0 };

  /** Asks each Judge in turn, retrying once where the provider allows, within the budget. */
  const runChain = async (request: JudgeRequest): Promise<Outcome> => {
    const deadline = startDeadline(settings.timeoutMs);
    let failure: Degraded = 'error';
    try {
      for (const judge of settings.judges) {
        for (let attempt = 1; attempt <= 2; attempt++) {
          if (deadline.expired()) return { failure: 'timeout' };
          try {
            const result = validateResult(
              await race(judge.judge(request, deadline.signal), deadline.signal),
            );
            return { answer: { result, judge: judge.id } };
          } catch (error) {
            if (deadline.expired()) return { failure: 'timeout' };
            failure = isJudgeError(error) ? error.kind : 'error';
            const wait =
              isJudgeError(error) && error.retryable ? (error.retryAfterMs ?? RETRY_DELAY_MS) : -1;
            // No retry when the provider says it cannot help, or the wait does not fit.
            if (attempt === 2 || wait < 0 || wait >= deadline.remaining()) break;
            try {
              await sleep(wait, deadline.signal);
            } catch {
              return { failure: 'timeout' };
            }
          }
        }
      }
      return { failure };
    } finally {
      deadline.dispose();
    }
  };

  /**
   * Answers from the cache, or runs the chain unless the circuit is open, and keeps the
   * breaker and cache current.
   */
  const ask = async (request: JudgeRequest, material: string): Promise<Outcome> => {
    const { cache } = settings;
    const key = cache === undefined ? undefined : await cacheKey(material);
    if (key !== undefined) {
      const cached = await safely(() => cache?.get(key));
      if (cached !== undefined) return { answer: cached, cached: true };
    }
    if (breaker.failures >= settings.breakerFailures && now() < breaker.openUntil) {
      return { failure: 'circuit-open' };
    }
    const outcome = await runChain(request);
    if ('answer' in outcome) {
      breaker.failures = 0;
      if (key !== undefined) {
        await safely(() => cache?.set(key, outcome.answer, settings.cacheTtlMs));
      }
    } else {
      breaker.failures++;
      if (breaker.failures >= settings.breakerFailures) {
        breaker.openUntil = now() + settings.breakerCooldownMs;
      }
    }
    return outcome;
  };

  const check = async (text: string, callOptions: HybridCheckOptions = {}): Promise<Verdict> => {
    if (typeof text !== 'string') {
      throw new TypeError(`check: expected a string, got ${typeof text}`);
    }
    const matches = settings.filter.find(text);
    const blocking = matches.filter((match) => SEVERITY_RANK[match.severity] >= 1);
    if (blocking.length > 0) return ruleBlock(matches, blocking);
    if (text.trim() === '') {
      return {
        flagged: false,
        action: 'allow',
        confidence: 1,
        reason: 'empty text',
        source: 'rules',
        matches,
      };
    }
    const signal = callOptions.signal;
    throwIfAborted(signal);
    const context = callOptions.context ?? settings.context;
    const aiText = cut(text, settings.maxAiChars);
    const material = keyMaterial({
      judges: judgeIds,
      context,
      policy: settings.policy,
      hints: matches,
      text: aiText,
    });
    let run = inFlight.get(material);
    if (run === undefined) {
      const nonce = randomHex();
      const request: JudgeRequest = {
        text: aiText,
        context,
        hints: matches,
        messages: {
          system: systemPrompt(context, settings.policy),
          user: userPrompt(aiText, nonce, matches),
        },
        nonce,
        schema: OUTPUT_SCHEMA,
      };
      run = ask(request, material).finally(() => inFlight.delete(material));
      inFlight.set(material, run);
    }
    // The run itself ignores callers' signals, because others may share it; a caller that
    // stops waiting only stops waiting.
    const outcome = signal === undefined ? await run : await race(run, signal);
    if (!('answer' in outcome)) {
      return degradedVerdict(outcome.failure, settings.onJudgeError, matches);
    }
    const verdict = judgeVerdict(
      outcome.answer.result,
      outcome.answer.judge,
      matches,
      settings.thresholds,
    );
    if (outcome.cached === true) verdict.cached = true;
    return verdict;
  };

  return Object.freeze({ check });
}

/** The thresholds and other settings, validated once at construction. */
export interface Settings {
  readonly filter: HybridOptions['filter'];
  readonly judges: readonly Judge[];
  readonly context: string | undefined;
  readonly policy: HybridOptions['policy'];
  readonly thresholds: { readonly block: number; readonly review: number };
  readonly onJudgeError: Action;
  readonly maxAiChars: number;
  readonly timeoutMs: number;
  readonly cache: VerdictCache | undefined;
  readonly cacheTtlMs: number;
  readonly breakerFailures: number;
  readonly breakerCooldownMs: number;
}

function settingsOf(options: HybridOptions): Settings {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('createHybridFilter: options are required');
  }
  const { filter } = options;
  if (typeof filter?.find !== 'function') {
    throw new TypeError('createHybridFilter: `filter` must be a Filter from createFilter');
  }
  const judges: readonly Judge[] = Array.isArray(options.judge)
    ? (options.judge as readonly Judge[])
    : [options.judge as Judge];
  if (judges.length === 0 || judges.some((judge) => typeof judge?.judge !== 'function')) {
    throw new TypeError('createHybridFilter: `judge` must be a Judge or a non-empty array of them');
  }
  const block = options.thresholds?.block ?? 0.8;
  const review = options.thresholds?.review ?? 0.5;
  if (!(review >= 0 && review <= block && block <= 1)) {
    throw new TypeError('createHybridFilter: thresholds need 0 ≤ review ≤ block ≤ 1');
  }
  const onJudgeError = options.onJudgeError ?? 'allow';
  if (!ACTIONS.includes(onJudgeError)) {
    throw new TypeError(`createHybridFilter: invalid onJudgeError ${JSON.stringify(onJudgeError)}`);
  }
  const maxAiChars = positiveInteger(options.maxAiChars ?? 2000, 'maxAiChars');
  const timeoutMs = positiveInteger(options.timeoutMs ?? 2500, 'timeoutMs');
  const breakerFailures = positiveInteger(
    options.circuitBreaker?.failures ?? 5,
    'circuitBreaker.failures',
  );
  const breakerCooldownMs = positiveInteger(
    options.circuitBreaker?.cooldownMs ?? 30_000,
    'circuitBreaker.cooldownMs',
  );
  let cache: VerdictCache | undefined;
  let cacheTtlMs = 24 * 60 * 60 * 1000;
  const option = options.cache;
  if (option === undefined || (option !== false && !isStore(option))) {
    const limits = option ?? {};
    cacheTtlMs = positiveInteger(limits.ttlMs ?? cacheTtlMs, 'cache.ttlMs');
    cache = memoryCache(positiveInteger(limits.max ?? 500, 'cache.max'), cacheTtlMs);
  } else if (option !== false) {
    cache = option;
  }
  return {
    filter,
    judges,
    context: options.context,
    policy: options.policy,
    thresholds: { block, review },
    onJudgeError,
    maxAiChars,
    timeoutMs,
    cache,
    cacheTtlMs,
    breakerFailures,
    breakerCooldownMs,
  };
}

function isStore(value: object): value is VerdictCache {
  const store = value as Partial<VerdictCache>;
  const hasGet = typeof store.get === 'function';
  const hasSet = typeof store.set === 'function';
  if (hasGet !== hasSet) {
    throw new TypeError('createHybridFilter: a custom `cache` needs both get and set');
  }
  return hasGet;
}

function positiveInteger(value: number, name: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new TypeError(`createHybridFilter: \`${name}\` must be a positive integer`);
  }
  return value;
}

/**
 * Runs a cache operation; a failing store counts as a miss. A Verdict never fails because
 * a cache did.
 */
async function safely<T>(operation: () => T | Promise<T>): Promise<T | undefined> {
  try {
    return await operation();
  } catch {
    return undefined;
  }
}

/** The Action a JudgeResult earns under the thresholds. Manipulation never passes unseen. */
export function actionFor(result: JudgeResult, thresholds: Settings['thresholds']): Action {
  let action: Action = 'allow';
  if (result.violation) {
    if (result.confidence >= thresholds.block) action = 'block';
    else if (result.confidence >= thresholds.review) action = 'review';
  }
  if (result.manipulation === true && action === 'allow') action = 'review';
  return action;
}

function judgeVerdict(
  result: JudgeResult,
  judge: string,
  matches: Match[],
  thresholds: Settings['thresholds'],
): Verdict {
  const action = actionFor(result, thresholds);
  const verdict: Verdict = {
    flagged: action !== 'allow',
    action,
    confidence: result.confidence,
    reason: result.reason,
    source: 'ai',
    matches,
    judge,
  };
  if (result.category !== undefined) verdict.category = result.category;
  if (result.severity !== undefined) verdict.severity = result.severity;
  return verdict;
}

function ruleBlock(matches: Match[], blocking: readonly Match[]): Verdict {
  const worst = blocking.reduce((a, b) =>
    SEVERITY_RANK[b.severity] > SEVERITY_RANK[a.severity] ? b : a,
  );
  return {
    flagged: true,
    action: 'block',
    confidence: 1,
    category: worst.category,
    severity: worst.severity,
    reason: `matched ${describeMatches(blocking)}`,
    source: 'rules',
    matches,
  };
}

/** A Verdict made without a Judge's answer: Layer 1 found nothing that blocks. */
export function degradedVerdict(kind: Degraded, action: Action, matches: Match[]): Verdict {
  const verdict: Verdict = {
    flagged: action !== 'allow',
    action,
    confidence: 0,
    reason: `no Judge answered (${kind}); fallback action ${action}`,
    source: 'rules',
    matches,
    degraded: kind,
  };
  const first = matches[0];
  if (first !== undefined) {
    verdict.category = first.category;
    verdict.severity = first.severity;
  }
  return verdict;
}

/** `bal (banglish, moderate), …` for at most 3 Matches; Roots come from the Lexicon. */
function describeMatches(matches: readonly Match[]): string {
  const shown = matches
    .slice(0, 3)
    .map((match) => `${match.root} (${match.lang}, ${match.severity})`);
  return matches.length > 3
    ? `${shown.join(', ')} and ${matches.length - 3} more`
    : shown.join(', ');
}

/** Rejects with the caller's reason once the caller has stopped waiting. */
function throwIfAborted(signal: AbortSignalLike | undefined): void {
  if (signal?.aborted === true) throw signal.reason;
}
