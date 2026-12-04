import { dropAllowed } from './allow';
import { type Candidate, surfaceCandidates } from './candidates';
import { buildIndexes, describe, type LanguageIndex } from './index-build';
import { joinedWords } from './join';
import { lookupCandidate } from './lookup';
import { findPhrases } from './phrase';
import { resolveOverlaps } from './resolve';
import { segment, type Word } from './segment';
import type {
  CleanOptions,
  Filter,
  FilterOptions,
  FindOptions,
  LanguageModule,
  Match,
} from './types';

const EDGE_RUN = /^[!|@]|[!|@]$/;

/** Builds an immutable Filter from Language modules (spec §2.3, §2.4). */
export function createFilter(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): Filter {
  const indexes = buildIndexes(options);
  const maxJoinLength = maxJoinLengthOf(indexes);

  const find = (text: string, _options?: FindOptions): Match[] => {
    assertString(text, 'find');
    const matches: Match[] = [];
    const segmented = segment(text);
    const words = [...segmented, ...joinedWords(text, segmented, maxJoinLength)];
    const bases = new Map<Word, string>();
    for (const word of words) {
      const candidates = surfaceCandidates(word);
      bases.set(word, (candidates[0] as Candidate).text);
      // A Word with an edge run of `! | @` leaves Embedded hits to its edge sub-Words, so
      // the run stays outside the Match, as for whole-word hits (spec §5.3, §5.12).
      const embedded = !EDGE_RUN.test(word.text);
      for (const index of indexes) {
        if (index.script !== word.script) continue;
        const hit = candidates
          .map((candidate) => lookupCandidate(index, candidate.text, embedded))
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
    // Phrase Entries span consecutive Words of one script (spec §5.10).
    for (const index of indexes) {
      const routed = segmented.filter((word) => word.script === index.script);
      for (const hit of findPhrases(text, routed, bases, index)) {
        matches.push({
          start: hit.start,
          end: hit.end,
          text: text.slice(hit.start, hit.end),
          root: hit.entry.root,
          lang: index.lang,
          severity: hit.entry.severity,
          category: hit.entry.category,
        });
      }
    }
    return resolveOverlaps(dropAllowed(matches, words, indexes, text.length), text.length);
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
    for (const key of index.words.keys()) longestKey = Math.max(longestKey, key.length);
    longestSuffixes = Math.max(longestSuffixes, index.stackedSuffixLength ?? 0);
  }
  return longestKey + longestSuffixes;
}

function assertString(text: unknown, method: string): asserts text is string {
  if (typeof text !== 'string') {
    throw new TypeError(`${method}: expected a string, got ${describe(text)}`);
  }
}
