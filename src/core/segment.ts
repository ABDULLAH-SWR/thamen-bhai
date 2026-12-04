import { foldLookalikes } from './lookalike';
import { normalize } from './normalize';
import type { Transformation } from './types';

export type Script = 'latin' | 'bengali';

/** A Word found in the input (spec §5.3). */
export interface Word {
  /** Normalized text of the Word. */
  text: string;
  /** UTF-16 index of the Word's start in the original input. */
  start: number;
  /** Exclusive end in the original input. */
  end: number;
  /** Which pipeline the Word is routed to: `bengali` → bn, `latin` → en and banglish. */
  script: Script;
  /** Transformations already applied to the Word (`lookalike`). */
  transformations: Transformation[];
  /** Index of the Segment the Word came from, counted over the whole input. */
  segment: number;
  /** Whether this is a sub-Word: a second reading of dual-role symbols (spec §5.3.5). */
  sub: boolean;
  /** Whether this is a joined Word, which gets no further surface Candidates (spec §5.6). */
  joined?: boolean;
}

const SPACE = /\s/u;
const WORD_CHAR = /[\p{L}\p{M}\p{N}]/u;
const LETTER = /\p{L}/u;
const LATIN_LETTER = /(?=\p{L})\p{Script=Latin}/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const LEET_SYMBOL = /[@$!|]/;
const DUAL_ROLE = /[!|@]/;
const WILDCARD = /[*#_]/;
const MARK = /\p{M}/u;
const BENGALI = /\p{Script=Bengali}/u;

/** Splits input into Words, each mapped back to the original text. */
export function segment(input: string): Word[] {
  const { norm, origStart, origEnd } = normalize(input);
  const words: Word[] = [];
  let segmentIndex = -1;
  for (const [chunkFrom, chunkTo] of runs(0, norm.length, (i) => !SPACE.test(norm[i] as string))) {
    for (const { from, to, bengali } of scriptSegments(norm, chunkFrom, chunkTo)) {
      segmentIndex++;
      const script: Script = bengali ? 'bengali' : 'latin';
      // Lookalike folding runs on the whole Segment, before it is split into Words.
      const original = norm.slice(from, to);
      const folded = bengali ? original : foldLookalikes(original);
      const pushWord = (wordFrom: number, wordTo: number, sub = true): void => {
        const text = folded.slice(wordFrom - from, wordTo - from);
        // Routing (spec §5.3.6): Bengali Words go to bn; other Words need a Latin letter.
        if (!(bengali ? LETTER : LATIN_LETTER).test(text)) return;
        const changed = text !== original.slice(wordFrom - from, wordTo - from);
        words.push({
          text,
          start: origStart[wordFrom] as number,
          end: origEnd[wordTo - 1] as number,
          script,
          transformations: changed ? ['lookalike'] : [],
          segment: segmentIndex,
          sub,
        });
      };
      const isWordChar = wordChars(norm, from, to);
      for (const [wordFrom, wordTo] of runs(from, to, (i) => isWordChar[i - from] === true)) {
        pushWord(wordFrom, wordTo, false);
        // Second reading (spec §5.3.5): edge sub-Words without the `! | @` edge runs...
        let coreFrom = wordFrom;
        while (coreFrom < wordTo && DUAL_ROLE.test(norm[coreFrom] as string)) coreFrom++;
        let coreTo = wordTo;
        while (coreTo > coreFrom && DUAL_ROLE.test(norm[coreTo - 1] as string)) coreTo--;
        const hasLead = coreFrom > wordFrom;
        const hasTrail = coreTo < wordTo;
        if (hasLead && hasTrail) {
          pushWord(wordFrom, coreTo);
          pushWord(coreFrom, wordTo);
        }
        if (hasLead || hasTrail) pushWord(coreFrom, coreTo);
        // ...then split sub-Words at dual-role symbols between two letters.
        const splits = dualRoleSplits(norm, coreFrom, coreTo);
        if (splits.length === 0) continue;
        let subFrom = coreFrom;
        for (const split of splits) {
          pushWord(subFrom, split);
          subFrom = split + 1;
        }
        pushWord(subFrom, coreTo);
      }
    }
  }
  return words;
}

/** Indices in (from, to) of `! | @` that sit between two letters. */
function dualRoleSplits(text: string, from: number, to: number): number[] {
  const result: number[] = [];
  for (let i = from + 1; i < to - 1; i++) {
    if (
      DUAL_ROLE.test(text[i] as string) &&
      LETTER.test(text[i - 1] as string) &&
      LETTER.test(text[i + 1] as string)
    ) {
      result.push(i);
    }
  }
  return result;
}

/**
 * Marks which units of a Segment are word characters (spec §5.3.4): letters, marks and
 * digits; runs of leet symbols that touch a letter or digit; then runs of Wildcards that
 * touch any word character.
 */
function wordChars(text: string, from: number, to: number): boolean[] {
  const units = text.slice(from, to);
  const letterOrDigit = perUnit(units, LETTER_OR_DIGIT);
  const result = perUnit(units, WORD_CHAR);
  promoteTouchingRuns(units, LEET_SYMBOL, letterOrDigit, result);
  promoteTouchingRuns(units, WILDCARD, result, result);
  return result;
}

/**
 * Tests each code point of `units` and records the answer on each of its UTF-16 units, so
 * a surrogate pair (an emoji) keeps later indices aligned with the text.
 */
function perUnit(units: string, test: RegExp): boolean[] {
  const result: boolean[] = [];
  for (const codePoint of units) {
    const value = test.test(codePoint);
    for (let k = 0; k < codePoint.length; k++) result.push(value);
  }
  return result;
}

/** Sets `result` for each maximal run of `symbol` units whose neighbor is set in `touching`. */
function promoteTouchingRuns(
  units: string,
  symbol: RegExp,
  touching: readonly boolean[],
  result: boolean[],
): void {
  for (const [start, end] of runs(0, units.length, (i) => symbol.test(units[i] as string))) {
    if (touching[start - 1] === true || touching[end] === true) result.fill(true, start, end);
  }
}

/** Maximal runs of indices in [from, to) that satisfy `test`, as [start, end) pairs. */
function runs(from: number, to: number, test: (index: number) => boolean): [number, number][] {
  const result: [number, number][] = [];
  let i = from;
  while (i < to) {
    if (!test(i)) {
      i++;
      continue;
    }
    const start = i;
    while (i < to && test(i)) i++;
    result.push([start, i]);
  }
  return result;
}

interface ScriptSegment {
  from: number;
  to: number;
  bengali: boolean;
}

/** Splits [from, to) wherever it changes between Bengali (with attached marks) and non-Bengali. */
function scriptSegments(text: string, from: number, to: number): ScriptSegment[] {
  const result: ScriptSegment[] = [];
  let start = from;
  let bengali = BENGALI.test(text[from] as string);
  for (let i = from + 1; i < to; i++) {
    const unit = text[i] as string;
    const unitBengali = MARK.test(unit) ? bengali : BENGALI.test(unit);
    if (unitBengali !== bengali) {
      result.push({ from: start, to: i, bengali });
      start = i;
      bengali = unitBengali;
    }
  }
  result.push({ from: start, to, bengali });
  return result;
}
