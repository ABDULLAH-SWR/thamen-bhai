import { allowedWords } from './allow';
import { type Candidate, surfaceCandidates as importedSurfaceCandidates } from './candidates';
import { buildIndexes, describe, type LanguageIndex } from './index-build';
import { forEachJoinedWord } from './join';
import { lookupCandidate as importedLookupCandidate } from './lookup';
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
  Transformation,
} from './types';

/**
 * Module-local copies of imported bindings used once per Word. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const surfaceCandidates = importedSurfaceCandidates;
const lookupCandidate = importedLookupCandidate;

/** Builds an immutable Filter from Language modules (spec §2.3, §2.4). */
export function createFilter(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): Filter {
  const indexes = buildIndexes(options);
  const maxJoinLength = maxJoinLengthOf(indexes);
  const phraseIndexes = indexes.filter((index) => index.phrases.size > 0);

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
    const allowed = allowedWords(indexes, text.length);
    // Base Candidates of the segmented Words, which Phrase matching reads; kept only when a
    // Phrase can match.
    const bases = new Map<Word, string>();
    const lookUp = (word: Word): void => {
      allowed.see(word);
      const candidates = surfaceCandidates(word);
      if (phraseIndexes.length > 0 && word.joined !== true) {
        bases.set(word, (candidates[0] as Candidate).text);
      }
      // A Word with an edge run of `! | @` leaves Embedded hits to its edge sub-Words, so
      // the run stays outside the Match, as for whole-word hits (spec §5.3, §5.12).
      const embedded = !hasEdgeRun(word.text);
      for (const index of indexes) {
        if (index.script !== word.script) continue;
        // Each Candidate that hits is a candidate Match; at most 8 per Word (ADR-0004).
        for (const candidate of candidates) {
          const hit = lookupCandidate(index, candidate.text, embedded);
          if (hit === undefined) continue;
          const transformations = [...candidate.transformations, ...hit.transformations];
          const [start, end] = matchSpan(text, word.start, word.end, transformations);
          push(start, end, hit.entry, index, { candidate: hit.candidate, transformations });
        }
      }
    };
    for (const word of segmented) lookUp(word);
    // Joined Words are looked up as they are made, so they are never all held at once.
    forEachJoinedWord(text, segmented, maxJoinLength, lookUp);
    // Phrase Entries span consecutive Words of one script (spec §5.10).
    for (const index of phraseIndexes) {
      const routed = segmented.filter((word) => word.script === index.script);
      for (const hit of findPhrases(text, routed, bases, index)) {
        push(hit.start, hit.end, hit.entry, index, {
          candidate: hit.candidate,
          transformations: hit.transformations,
        });
      }
    }
    const kept = resolveOverlaps(allowed.drop(matches), text.length);
    // `explain` is reported only when asked for (spec §5.11.4). Copying the few kept Matches
    // without it is cheaper than deleting the property, which slows the objects down.
    if (options?.explain === true) return kept;
    return kept.map(({ start, end, text, root, lang, severity, category }) => ({
      start,
      end,
      text,
      root,
      lang,
      severity,
      category,
    }));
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
    longestKey = Math.max(longestKey, index.longestKey);
    longestSuffixes = Math.max(longestSuffixes, index.stackedSuffixLength ?? 0);
  }
  return longestKey + longestSuffixes;
}

/**
 * The span of a hit on a Word, without the symbols at its edges that are not read as
 * letters, so `#bokachoda` and `__fuck__` match only the letters, and `keepFirst` keeps the
 * first letter (spec §5.12). Wildcards `* # _` stay only when a `wildcard` reading made them
 * part of the key (an Embedded key never holds one); `@ $ ! |` go only when `strip-symbols`
 * removed them and `leet` did not read them as letters.
 */
function matchSpan(
  text: string,
  start: number,
  end: number,
  transformations: readonly Transformation[],
): [number, number] {
  const keepWildcards =
    transformations.includes('wildcard') && !transformations.includes('embedded');
  const trimSymbols =
    transformations.includes('strip-symbols') && !transformations.includes('leet');
  const trimmed = (unit: number): boolean =>
    trimSymbols ? isSymbolUnit(unit) : !keepWildcards && isWildcardUnit(unit);
  let from = start;
  while (from < end && trimmed(text.charCodeAt(from))) from++;
  let to = end;
  while (to > from && trimmed(text.charCodeAt(to - 1))) to--;
  return from < to ? [from, to] : [start, end];
}

/** `* # _` */
function isWildcardUnit(unit: number): boolean {
  return unit === 0x2a || unit === 0x23 || unit === 0x5f;
}

/** `* # _ @ $ ! |` */
function isSymbolUnit(unit: number): boolean {
  return isWildcardUnit(unit) || unit === 0x40 || unit === 0x24 || unit === 0x21 || unit === 0x7c;
}

/** Whether `text` starts or ends with `! | @`. */
function hasEdgeRun(text: string): boolean {
  const first = text.charCodeAt(0);
  const last = text.charCodeAt(text.length - 1);
  return (
    first === 0x21 ||
    first === 0x7c ||
    first === 0x40 ||
    last === 0x21 ||
    last === 0x7c ||
    last === 0x40
  );
}

function assertString(text: unknown, method: string): asserts text is string {
  if (typeof text !== 'string') {
    throw new TypeError(`${method}: expected a string, got ${describe(text)}`);
  }
}
