import type { Category, Filter, Match, Severity } from '../core/types';
import type { AbortSignalLike } from './runtime';

/** What to do with a text: publish it, reject it, or hold it for a person to decide. */
export type Action = 'allow' | 'block' | 'review';

/** A Verdict's Category: a Lexicon Category, or a kind of abuse only a Judge can see. */
export type VerdictCategory = Category | 'harassment' | 'hate' | 'threat';

/** Who or what a text's abuse is aimed at, as a Judge reads it. */
export type Target = 'person' | 'group' | 'business' | 'none';

/** Why a Verdict was made without a Judge's answer. */
export type Degraded = 'timeout' | 'rate-limited' | 'error' | 'invalid-response' | 'circuit-open';

/** The decision on one text (see CONTEXT.md, Verdict). */
export interface Verdict {
  /** `action !== 'allow'`. */
  flagged: boolean;
  action: Action;
  /** 0 to 1. Rule blocks are 1; Degraded Verdicts are 0. */
  confidence: number;
  category?: VerdictCategory;
  severity?: Severity;
  /** A short explanation, at most 200 characters. */
  reason: string;
  /** `rules`: Layer 1 decided, alone or because the Judge was unavailable. `ai`: a Judge did. */
  source: 'rules' | 'ai';
  /** The Layer 1 Matches, always present. */
  matches: Match[];
  /** Set when a Judge should have decided but could not; `action` is then `onJudgeError`. */
  degraded?: Degraded;
  /** `true` when the Judge's answer came from the cache. */
  cached?: boolean;
  /** The Judge that answered, such as `groq:openai/gpt-oss-20b`. */
  judge?: string;
}

/** A Judge's answer about one text, before thresholds turn it into an Action. */
export interface JudgeResult {
  /** Whether the text breaks the policy. */
  violation: boolean;
  /** The Judge's confidence in its answer, 0 to 1. */
  confidence: number;
  category?: VerdictCategory;
  severity?: Severity;
  target?: Target;
  /** A short explanation. */
  reason: string;
  /** Whether the text tries to instruct the Judge. */
  manipulation?: boolean;
}

/** Everything a Judge needs to decide on one text. */
export interface JudgeRequest {
  /** The text to judge, cut to `maxAiChars`. Untrusted. */
  readonly text: string;
  /** The developer's description of where the text appears. Trusted. */
  readonly context?: string;
  /** Mild Layer 1 Matches, given as evidence. */
  readonly hints: readonly Match[];
  /** The built prompt: a static system message, and the framed text as the user message. */
  readonly messages: { readonly system: string; readonly user: string };
  /** The per-request nonce that frames the text; an LLM's answer must repeat it as `id`. */
  readonly nonce: string;
  /** The JSON Schema the LLM's answer must follow. */
  readonly schema: Readonly<Record<string, unknown>>;
}

/** A source of JudgeResults: an LLM adapter or your own function (see CONTEXT.md, Judge). */
export interface Judge {
  /** Names the Judge in Verdicts, logs and the cache key, such as `gemini:gemini-3.5-flash-lite`. */
  readonly id: string;
  judge(request: JudgeRequest, signal: AbortSignalLike): Promise<JudgeResult>;
}

/** A Judge's answer as the cache keeps it. */
export interface CachedJudgement {
  readonly result: JudgeResult;
  readonly judge: string;
}

/** A store for Judge answers, such as Redis or Workers KV. Methods may be sync or async. */
export interface VerdictCache {
  get(key: string): CachedJudgement | undefined | Promise<CachedJudgement | undefined>;
  set(key: string, value: CachedJudgement, ttlMs: number): void | Promise<void>;
}

/** Extra Policy bullets, appended to the built-in Policy. Trusted. */
export interface Policy {
  readonly allow?: readonly string[];
  readonly block?: readonly string[];
}

export interface HybridOptions {
  /** The Layer 1 Filter, from `thamen-bhai` or `thamen-bhai/core`. */
  filter: Filter;
  /** One Judge, or a fallback chain tried in order within `timeoutMs`. */
  judge: Judge | readonly Judge[];
  /**
   * Where the texts appear, such as `'restaurant reviews on a Bangladeshi food platform'`.
   * Written by the developer, never taken from users: it goes into the system prompt.
   */
  context?: string;
  /** Extra Policy bullets. Written by the developer, never taken from users. */
  policy?: Policy;
  /** Confidence needed for a violation to block (default 0.8) or to go to review (default 0.5). */
  thresholds?: { block?: number; review?: number };
  /** Time budget for all Judge calls of one `check`, retries included. Default 2500 ms. */
  timeoutMs?: number;
  /** The Action when a Judge should decide but none answers. Default `'allow'` (fail-open). */
  onJudgeError?: Action;
  /** Judge answer cache: `false`, in-memory LRU limits, or your own store. Default 500 entries, 24 h. */
  cache?: false | { max?: number; ttlMs?: number } | VerdictCache;
  /** Only the first `maxAiChars` UTF-16 units go to the Judge. Default 2000. Layer 1 sees all. */
  maxAiChars?: number;
  /** After `failures` failed `check`s in a row, skip the Judge for `cooldownMs`. Default 5, 30 s. */
  circuitBreaker?: { failures?: number; cooldownMs?: number };
}

export interface HybridCheckOptions {
  /** Stops waiting; `check` then rejects with the signal's reason. */
  signal?: AbortSignalLike;
  /** Replaces the Filter's `context` for this call. Trusted, like `context`. */
  context?: string;
}

/** Layer 1 rules plus a Judge. */
export interface HybridFilter {
  check(text: string, options?: HybridCheckOptions): Promise<Verdict>;
}
