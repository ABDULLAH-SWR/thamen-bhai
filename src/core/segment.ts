import {
  BENGALI as importedBengali,
  classOf as importedClassOf,
  LATIN as importedLatin,
  LETTER as importedLetter,
  MARK as importedMark,
  NUMBER as importedNumber,
  SPACE as importedSpace,
} from './chars';
import { foldLookalikes } from './lookalike';
import { normalize } from './normalize';
import type { Transformation } from './types';

/**
 * Module-local copies of imported bindings used once per character. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const BENGALI = importedBengali;
const classOf = importedClassOf;
const LATIN = importedLatin;
const LETTER = importedLetter;
const MARK = importedMark;
const NUMBER = importedNumber;
const SPACE = importedSpace;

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
  transformations: readonly Transformation[];
  /** Index of the Segment the Word came from, counted over the whole input. */
  segment: number;
  /** Whether this is a sub-Word: a second reading of dual-role symbols (spec §5.3.5). */
  sub: boolean;
  /** Whether this is a joined Word, which gets no further surface Candidates (spec §5.6). */
  joined?: boolean;
}

/**
 * Per-unit flags of the normalized text. SPACE, BENGALI, MARK and LETTER describe the unit
 * itself, as the original per-unit tests did, so a surrogate half has none of them. The
 * rest describe the whole code point the unit belongs to: a word character (`\p{L}`,
 * `\p{M}`, `\p{N}`), a letter or digit, a Latin letter.
 */
const WORD_CHAR = 64;
const LETTER_OR_DIGIT = 128;

const NO_TRANSFORMATIONS: readonly Transformation[] = [];
const LOOKALIKE: readonly Transformation[] = ['lookalike'];
const LATIN_LETTER = /(?=\p{L})\p{Script=Latin}/u;

/** Splits input into Words, each mapped back to the original text. */
export function segment(input: string): Word[] {
  const { norm, origStart, origEnd } = normalize(input);
  const flags = classify(norm);
  const isWord = new Uint8Array(norm.length);
  const words: Word[] = [];
  let segmentIndex = -1;

  /** The Words of one Segment, [from, to) in `norm`. */
  const segmentWords = (from: number, to: number, bengali: boolean): void => {
    segmentIndex++;
    const script: Script = bengali ? 'bengali' : 'latin';
    // Lookalike folding runs on the whole Segment, before it is split into Words.
    const original = norm.slice(from, to);
    const folded = bengali ? original : foldLookalikes(original);
    const lookalike = folded !== original;
    const pushWord = (wordFrom: number, wordTo: number, sub = true): void => {
      // Routing (spec §5.3.6): Bengali Words go to bn; other Words need a Latin letter.
      const text = folded.slice(wordFrom - from, wordTo - from);
      if (lookalike ? !LATIN_LETTER.test(text) : !has(flags, wordFrom, wordTo, bengali)) return;
      const changed = lookalike && text !== original.slice(wordFrom - from, wordTo - from);
      words.push({
        text,
        start: origStart[wordFrom] as number,
        end: origEnd[wordTo - 1] as number,
        script,
        transformations: changed ? LOOKALIKE : NO_TRANSFORMATIONS,
        segment: segmentIndex,
        sub,
      });
    };
    markWordChars(norm, flags, from, to, isWord);
    let wordFrom = from;
    while (wordFrom < to) {
      if (isWord[wordFrom] === 0) {
        wordFrom++;
        continue;
      }
      let wordTo = wordFrom + 1;
      while (wordTo < to && isWord[wordTo] === 1) wordTo++;
      pushWord(wordFrom, wordTo, false);
      // Second reading (spec §5.3.5): edge sub-Words without the `! | @` edge runs...
      let coreFrom = wordFrom;
      while (coreFrom < wordTo && isDualRole(norm.charCodeAt(coreFrom))) coreFrom++;
      let coreTo = wordTo;
      while (coreTo > coreFrom && isDualRole(norm.charCodeAt(coreTo - 1))) coreTo--;
      const hasLead = coreFrom > wordFrom;
      const hasTrail = coreTo < wordTo;
      if (hasLead && hasTrail) {
        pushWord(wordFrom, coreTo);
        pushWord(coreFrom, wordTo);
      }
      if (hasLead || hasTrail) pushWord(coreFrom, coreTo);
      // ...then split sub-Words at dual-role symbols between two letters.
      let subFrom = coreFrom;
      for (let i = coreFrom + 1; i < coreTo - 1; i++) {
        if (
          isDualRole(norm.charCodeAt(i)) &&
          ((flags[i - 1] as number) & LETTER) !== 0 &&
          ((flags[i + 1] as number) & LETTER) !== 0
        ) {
          pushWord(subFrom, i);
          subFrom = i + 1;
        }
      }
      if (subFrom > coreFrom) pushWord(subFrom, coreTo);
      wordFrom = wordTo;
    }
  };

  // Chunks are maximal runs of non-whitespace; each splits into Segments wherever it
  // changes between Bengali (with attached marks) and non-Bengali.
  let i = 0;
  while (i < norm.length) {
    if (((flags[i] as number) & SPACE) !== 0) {
      i++;
      continue;
    }
    let from = i;
    let bengali = ((flags[i] as number) & BENGALI) !== 0;
    for (i++; i < norm.length; i++) {
      const unit = flags[i] as number;
      if ((unit & SPACE) !== 0) break;
      // A mark stays with the Segment before it, unless it is a Bengali vowel sign split off
      // by a separator, as in `খ.া.ন.কি`: then it starts a Bengali Segment of its own.
      const unitBengali =
        (unit & MARK) !== 0 && !isDetachedBengaliMark(unit, flags[i - 1] as number)
          ? bengali
          : (unit & BENGALI) !== 0;
      if (unitBengali !== bengali) {
        segmentWords(from, i, bengali);
        from = i;
        bengali = unitBengali;
      }
    }
    segmentWords(from, i, bengali);
  }
  return words;
}

/** A Bengali mark right after a unit that is not a word character. */
function isDetachedBengaliMark(unit: number, previous: number): boolean {
  return (unit & BENGALI) !== 0 && (previous & WORD_CHAR) === 0;
}

/**
 * Whether [from, to) holds a letter or mark (Bengali) or a Latin letter (other Segments).
 * A Bengali Word may be a lone vowel sign, so `খ া ন কি` can be joined (spec §5.6).
 */
function has(flags: Uint8Array, from: number, to: number, bengali: boolean): boolean {
  const wanted = bengali ? LETTER | MARK : LATIN;
  for (let i = from; i < to; i++) if (((flags[i] as number) & wanted) !== 0) return true;
  return false;
}

/** Flags of every unit of `text` (see WORD_CHAR). */
function classify(text: string): Uint8Array {
  const flags = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        // A surrogate pair: only the code point's word classes, on both units.
        const classes = classOf((unit - 0xd800) * 0x400 + (low - 0xdc00) + 0x10000);
        const pair =
          (classes & LATIN) |
          ((classes & (LETTER | MARK | NUMBER)) !== 0 ? WORD_CHAR : 0) |
          ((classes & (LETTER | NUMBER)) !== 0 ? LETTER_OR_DIGIT : 0);
        flags[i] = pair;
        flags[i + 1] = pair;
        i++;
        continue;
      }
    }
    const classes = classOf(unit);
    flags[i] =
      classes |
      ((classes & (LETTER | MARK | NUMBER)) !== 0 ? WORD_CHAR : 0) |
      ((classes & (LETTER | NUMBER)) !== 0 ? LETTER_OR_DIGIT : 0);
  }
  return flags;
}

/**
 * Marks which units of a Segment are word characters (spec §5.3.4): letters, marks and
 * digits; runs of leet symbols that touch a letter or digit; then runs of Wildcards that
 * touch any word character.
 */
function markWordChars(
  text: string,
  flags: Uint8Array,
  from: number,
  to: number,
  isWord: Uint8Array,
): void {
  for (let i = from; i < to; i++) isWord[i] = ((flags[i] as number) & WORD_CHAR) !== 0 ? 1 : 0;
  for (let i = from; i < to; ) {
    if (!isLeetSymbol(text.charCodeAt(i))) {
      i++;
      continue;
    }
    const start = i;
    while (i < to && isLeetSymbol(text.charCodeAt(i))) i++;
    if (
      (start > from && ((flags[start - 1] as number) & LETTER_OR_DIGIT) !== 0) ||
      (i < to && ((flags[i] as number) & LETTER_OR_DIGIT) !== 0)
    ) {
      isWord.fill(1, start, i);
    }
  }
  for (let i = from; i < to; ) {
    if (!isWildcard(text.charCodeAt(i))) {
      i++;
      continue;
    }
    const start = i;
    while (i < to && isWildcard(text.charCodeAt(i))) i++;
    if ((start > from && isWord[start - 1] === 1) || (i < to && isWord[i] === 1)) {
      isWord.fill(1, start, i);
    }
  }
}

/** `@ $ ! |` */
function isLeetSymbol(unit: number): boolean {
  return unit === 0x40 || unit === 0x24 || unit === 0x21 || unit === 0x7c;
}

/** `! | @`: a leetspeak letter or punctuation (spec §5.3.5). */
function isDualRole(unit: number): boolean {
  return unit === 0x21 || unit === 0x7c || unit === 0x40;
}

/** `* # _` */
function isWildcard(unit: number): boolean {
  return unit === 0x2a || unit === 0x23 || unit === 0x5f;
}
