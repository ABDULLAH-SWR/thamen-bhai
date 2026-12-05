import type { Match, Severity } from '../core/types';
import { isJudgeError } from './errors';
import { OUTPUT_SCHEMA, systemPrompt, userPrompt } from './prompt';
import { type AbortSignalLike, randomHex } from './runtime';
import type {
  Action,
  Degraded,
  HybridCheckOptions,
  HybridFilter,
  HybridOptions,
  Judge,
  JudgeRequest,
  JudgeResult,
  Verdict,
} from './types';
import { cut, validateResult } from './validate';

const SEVERITY_RANK: Readonly<Record<Severity, number>> = { mild: 0, moderate: 1, severe: 2 };
const ACTIONS: readonly Action[] = ['allow', 'block', 'review'];

/**
 * Layer 1 rules plus a Judge (ADR-0006). A moderate or severe Match blocks without asking
 * the Judge, and no Judge answer can undo it. Everything else, mild Matches included, goes
 * to the Judge; when no Judge answers, `onJudgeError` decides.
 */
export function createHybridFilter(options: HybridOptions): HybridFilter {
  const settings = settingsOf(options);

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
    const context = callOptions.context ?? settings.context;
    const nonce = randomHex();
    const aiText = cut(text, settings.maxAiChars);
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
    const signal = callOptions.signal;
    let failure: Degraded = 'error';
    for (const judge of settings.judges) {
      throwIfAborted(signal);
      try {
        const result = validateResult(await judge.judge(request, signal ?? NEVER));
        return judgeVerdict(result, judge.id, matches, settings.thresholds);
      } catch (error) {
        throwIfAborted(signal);
        failure = isJudgeError(error) ? error.kind : 'error';
      }
    }
    return degradedVerdict(failure, settings.onJudgeError, matches);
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
  const maxAiChars = options.maxAiChars ?? 2000;
  if (!Number.isInteger(maxAiChars) || maxAiChars < 1) {
    throw new TypeError('createHybridFilter: `maxAiChars` must be a positive integer');
  }
  return {
    filter,
    judges,
    context: options.context,
    policy: options.policy,
    thresholds: { block, review },
    onJudgeError,
    maxAiChars,
  };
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

/** A signal that never aborts, for Judges called without one. */
const NEVER = Object.freeze({
  aborted: false,
  addEventListener() {},
  removeEventListener() {},
});

/** Rejects with the caller's reason once the caller has stopped waiting. */
function throwIfAborted(signal: AbortSignalLike | undefined): void {
  if (signal?.aborted === true) throw signal.reason;
}
