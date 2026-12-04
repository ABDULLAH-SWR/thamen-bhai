import { WILDCARD as importedWildcard } from './candidates';
import type { LanguageIndex } from './index-build';
import { mayContain as importedMayContain } from './key-filter';
import type { Entry, Transformation } from './types';

/**
 * Module-local copies of imported bindings used once per lookup. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const WILDCARD = importedWildcard;
const mayContain = importedMayContain;

/** An Entry found for a Candidate. */
export interface Hit {
  entry: Entry;
  /** The Candidate as looked up, folded for the Language. */
  candidate: string;
  /** Transformations added by lookup: folding, `embedded`, one `suffix` per suffix. */
  transformations: Transformation[];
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
  // Folding counts only when it changed the Candidate (spec §5.7, §5.8).
  const hit = (entry: Entry, added: readonly Transformation[]): Hit => ({
    entry,
    candidate: text,
    transformations: text === candidate ? [...added] : [index.foldKind, ...added],
  });
  const entry = lookupKey(index, text);
  if (entry !== undefined) return hit(entry, []);
  // Embedded Entries run after folding and before suffix stripping (spec §5.9).
  const inside = embedded ? index.embedded.search(text) : undefined;
  if (inside !== undefined) return hit(inside[1], ['embedded']);
  if (index.stems === undefined) return undefined;
  let found: Hit | undefined;
  index.stems(text, (stem, suffixes) => {
    const stemEntry = lookupKey(index, stem);
    // Entries with `suffixes: false` match only unstripped Candidates.
    if (stemEntry === undefined || stemEntry.suffixes === false) return false;
    found = hit(stemEntry, new Array<Transformation>(suffixes).fill('suffix'));
    return true;
  });
  return found;
}

/**
 * Looks up one key in a Language's index. A key with Wildcards is compared, letter by
 * letter, with the index keys of equal length (spec §5.5).
 */
export function lookupKey(index: LanguageIndex, key: string): Entry | undefined {
  // No index key is longer, so a longer key misses without hashing it.
  if (key.length > index.longestKey) return undefined;
  if (!key.includes(WILDCARD)) {
    return mayContain(index.wordFilter, key) ? index.words.get(key) : undefined;
  }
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
