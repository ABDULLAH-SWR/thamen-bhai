import type { Match } from '../core/types';
import { PROMPT_VERSION } from './prompt';
import { now, sha256 } from './runtime';
import type { CachedJudgement, Policy, VerdictCache } from './types';

/** An in-memory store that keeps the `max` most recently used answers for `ttlMs` each. */
export function memoryCache(max: number, ttlMs: number): VerdictCache {
  const entries = new Map<string, { value: CachedJudgement; expires: number }>();
  return {
    get(key) {
      const entry = entries.get(key);
      if (entry === undefined) return undefined;
      entries.delete(key);
      if (entry.expires <= now()) return undefined;
      entries.set(key, entry); // most recently used last
      return entry.value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, { value, expires: now() + ttlMs });
      while (entries.size > max) {
        const oldest = entries.keys().next().value as string;
        entries.delete(oldest);
      }
    },
  };
}

/**
 * The cache key of one Judge question: everything that can change the answer. That is the
 * prompt version, the Judge chain, the context and Policy, the hints, and the text
 * normalized with NFKC, lowercase and collapsed whitespace. It is hashed, so the key never
 * holds the text itself.
 */
export function cacheKey(parts: {
  judges: readonly string[];
  context: string | undefined;
  policy: Policy | undefined;
  hints: readonly Match[];
  text: string;
}): Promise<string> {
  const text = parts.text.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
  return sha256(
    JSON.stringify([
      PROMPT_VERSION,
      parts.judges,
      parts.context ?? null,
      parts.policy ?? null,
      parts.hints.map((match) => `${match.lang}:${match.root}:${match.severity}`),
      text,
    ]),
  );
}
