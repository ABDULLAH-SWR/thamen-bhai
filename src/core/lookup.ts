import { WILDCARD } from './candidates';
import type { LanguageIndex } from './index-build';
import type { Entry } from './types';

/**
 * Looks up one key in a Language's index. A key with Wildcards is compared, letter by
 * letter, with the index keys of equal length (spec §5.5).
 */
export function lookupKey(index: LanguageIndex, key: string): Entry | undefined {
  if (!key.includes(WILDCARD)) return index.words.get(key);
  for (const [indexKey, entry] of index.wildcards.get(key.length) ?? []) {
    if (matchesPattern(key, indexKey)) return entry;
  }
  return undefined;
}

function matchesPattern(pattern: string, key: string): boolean {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] !== WILDCARD && pattern[i] !== key[i]) return false;
  }
  return true;
}
