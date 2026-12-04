import { dropAllowed } from './allow';
import { type Candidate, surfaceCandidates } from './candidates';
import { buildIndexes, describe, type LanguageIndex } from './index-build';
import { joinedWords } from './join';
import { lookupCandidate } from './lookup';
import { maskMatches } from './mask';
import { findPhrases } from './phrase';
import { resolveOverlaps } from './resolve';
import { segment, type Word } from './segment';
import type {
  CleanOptions,
  Entry,
  Filter,
  FilterOptions,
  FindOptions,
  LanguageModule,
  Match,
  MatchExplanation,
} from './types';

const EDGE_RUN = /^[!|@]|[!|@]$/;

/** Builds an immutable Filter from Language modules (spec §2.3, §2.4). */
export function createFilter(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): Filter {
  const indexes = buildIndexes(options);
  const maxJoinLength = maxJoinLengthOf(indexes);

  const find = (text: string, options?: FindOptions): Match[] => {
    assertString(text, 'find');
    // Every candidate Match carries its explanation, which overlap resolution ranks by.
    const matches: Match[] = [];
    const push = (
      start: number,
      end: number,
      entry: Entry,
      index: LanguageIndex,
      explain: MatchExplanation,
    ): void => {
      matches.push({
        start,
        end,
        text: text.slice(start, end),
        root: entry.root,
        lang: index.lang,
        severity: entry.severity,
        category: entry.category,
        explain,
      });
    };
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
        // Each Candidate that hits is a candidate Match; at most 8 per Word (ADR-0004).
        for (const candidate of candidates) {
          const hit = lookupCandidate(index, candidate.text, embedded);
          if (hit === undefined) continue;
          push(word.start, word.end, hit.entry, index, {
            candidate: hit.candidate,
            transformations: [...candidate.transformations, ...hit.transformations],
          });
        }
      }
    }
    // Phrase Entries span consecutive Words of one script (spec §5.10).
    for (const index of indexes) {
      const routed = segmented.filter((word) => word.script === index.script);
      for (const hit of findPhrases(text, routed, bases, index)) {
        push(hit.start, hit.end, hit.entry, index, {
          candidate: hit.candidate,
          transformations: hit.transformations,
        });
      }
    }
    const kept = resolveOverlaps(dropAllowed(matches, words, indexes, text.length), text.length);
    // `explain` is reported only when asked for (spec §5.11.4).
    if (options?.explain !== true) for (const match of kept) delete match.explain;
    return kept;
  };

  return Object.freeze({
    check(text: string): boolean {
      assertString(text, 'check');
      return find(text).length > 0;
    },
    find,
    clean(text: string, options?: CleanOptions): string {
      assertString(text, 'clean');
      return maskMatches(text, find(text), options);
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
