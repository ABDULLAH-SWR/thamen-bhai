import { WILDCARD } from './candidates';
import type { LanguageIndex } from './index-build';
import type { Entry } from './types';

/** An Entry found for a Candidate, and the key that hit the index. */
export interface Hit {
  entry: Entry;
  key: string;
  /** Suffixes stripped from the Candidate to reach `key`. */
  suffixes: number;
}

/**
 * Folds and looks up a Candidate, then searches it for Embedded keys, then tries its
 * suffix-stripped stems (spec §5.7, §5.9). `embedded: false` skips the Embedded search.
 */
export function lookupCandidate(
  index: LanguageIndex,
  candidate: string,
  embedded = true,
): Hit | undefined {
  const text = index.fold === undefined ? candidate : index.fold(candidate);
  const entry = lookupKey(index, text);
  if (entry !== undefined) return { entry, key: text, suffixes: 0 };
  // Embedded Entries run after folding and before suffix stripping (spec §5.9).
  const inside = embedded ? index.embedded.search(text) : undefined;
  if (inside !== undefined) return { entry: inside[1], key: inside[0], suffixes: 0 };
  for (const stem of index.stems?.(text) ?? []) {
    const stemEntry = lookupKey(index, stem.text);
    // Entries with `suffixes: false` match only unstripped Candidates.
    if (stemEntry !== undefined && stemEntry.suffixes !== false) {
      return { entry: stemEntry, key: stem.text, suffixes: stem.suffixes };
    }
  }
  return undefined;
}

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
