import { surfaceCandidates } from './candidates';
import { buildIndexes, describe, type LanguageIndex } from './index-build';
import { joinedWords } from './join';
import { lookupCandidate } from './lookup';
import { resolveOverlaps } from './resolve';
import { segment } from './segment';
import type {
  CleanOptions,
  Filter,
  FilterOptions,
  FindOptions,
  LanguageModule,
  Match,
} from './types';

/** Builds an immutable Filter from Language modules (spec §2.3, §2.4). */
export function createFilter(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): Filter {
  const indexes = buildIndexes(options);
  const maxJoinLength = maxJoinLengthOf(indexes);

  const find = (text: string, _options?: FindOptions): Match[] => {
    assertString(text, 'find');
    const matches: Match[] = [];
    const words = segment(text);
    for (const word of [...words, ...joinedWords(text, words, maxJoinLength)]) {
      const candidates = surfaceCandidates(word);
      for (const index of indexes) {
        if (index.script !== word.script) continue;
        const hit = candidates
          .map((candidate) => lookupCandidate(index, candidate.text))
          .find((found) => found !== undefined);
        if (hit === undefined) continue;
        const { entry } = hit;
        matches.push({
          start: word.start,
          end: word.end,
          text: text.slice(word.start, word.end),
          root: entry.root,
          lang: index.lang,
          severity: entry.severity,
          category: entry.category,
        });
      }
    }
    return resolveOverlaps(matches, text.length);
  };

  return Object.freeze({
    check(text: string): boolean {
      assertString(text, 'check');
      return find(text).length > 0;
    },
    find,
    clean(text: string, _options?: CleanOptions): string {
      assertString(text, 'clean');
      return text;
    },
  });
}

/**
 * `maxJoinLength` (spec §5.6): the longest single-word key plus the longest stack of
 * suffixes in any enabled Language. A longer joined Candidate could never hit.
 */
function maxJoinLengthOf(indexes: readonly LanguageIndex[]): number {
  let longestKey = 0;
  let longestSuffixes = 0;
  for (const index of indexes) {
    for (const key of index.words.keys()) {
      if (!/\s/u.test(key)) longestKey = Math.max(longestKey, key.length);
    }
    longestSuffixes = Math.max(longestSuffixes, index.stackedSuffixLength ?? 0);
  }
  return longestKey + longestSuffixes;
}

function assertString(text: unknown, method: string): asserts text is string {
  if (typeof text !== 'string') {
    throw new TypeError(`${method}: expected a string, got ${describe(text)}`);
  }
}
