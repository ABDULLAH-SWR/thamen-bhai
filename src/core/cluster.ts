import {
  classAt as importedClassAt,
  codePointLength as importedCodePointLength,
  LETTER as importedLetter,
  MARK as importedMark,
  NUMBER as importedNumber,
} from './chars';

/**
 * Module-local copies of imported bindings used once per character. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const classAt = importedClassAt;
const codePointLength = importedCodePointLength;
const LETTER = importedLetter;
const MARK = importedMark;
const NUMBER = importedNumber;

const PICTOGRAPH = /\p{Extended_Pictographic}/u;
const HASANTA = 0x09cd;
const ZWJ = 0x200d;
const ZWNJ = 0x200c;

/** Splits text into Clusters (spec §5.12), without Intl.Segmenter. */
export function clusters(text: string): string[] {
  const result: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = clusterEnd(text, start);
    result.push(text.slice(start, end));
    start = end;
  }
  return result;
}

/** Whether `text` holds at least `count` Clusters. */
export function hasClusters(text: string, count: number): boolean {
  let start = 0;
  for (let found = 0; found < count; found++) {
    if (start >= text.length) return false;
    start = clusterEnd(text, start);
  }
  return true;
}

/** End of the Cluster that starts at `start`. */
export function clusterEnd(text: string, start: number): number {
  let end = baseWithMarks(text, start);
  if (isBengaliConsonant(text.charCodeAt(start))) end = joinConjuncts(text, end);
  return joinEmojiSequence(text, end);
}

/** `[ক-হৎড়ঢ়য়ৰৱ]` */
function isBengaliConsonant(unit: number): boolean {
  return (
    (unit >= 0x0995 && unit <= 0x09b9) ||
    unit === 0x09ce ||
    unit === 0x09dc ||
    unit === 0x09dd ||
    unit === 0x09df ||
    unit === 0x09f0 ||
    unit === 0x09f1
  );
}

/** Extends a Bengali Cluster over `hasanta [ZWJ|ZWNJ] consonant marks*`, repeatedly. */
function joinConjuncts(text: string, end: number): number {
  for (;;) {
    if (text.charCodeAt(end - 1) !== HASANTA) return end;
    let next = end;
    const joiner = text.charCodeAt(next);
    if (joiner === ZWJ || joiner === ZWNJ) next++;
    if (next >= text.length || !isBengaliConsonant(text.charCodeAt(next))) return end;
    end = baseWithMarks(text, next);
  }
}

/** Extends a Cluster over `ZWJ pictograph marks*`, repeatedly. */
function joinEmojiSequence(text: string, end: number): number {
  while (
    text.charCodeAt(end) === ZWJ &&
    end + 1 < text.length &&
    PICTOGRAPH.test(String.fromCodePoint(text.codePointAt(end + 1) as number))
  ) {
    end = baseWithMarks(text, end + 1);
  }
  return end;
}

/**
 * End of one code point plus every `\p{M}` code point after it (a normalization group, §5.2),
 * or plus at most `maxMarks` of them.
 */
export function baseWithMarks(
  text: string,
  start: number,
  maxMarks = Number.POSITIVE_INFINITY,
): number {
  let end = start + codePointLength(text, start);
  if (detachesBengaliMark(text, start, end)) return end;
  let marks = 0;
  // No mark is below U+0300, so most text skips the class lookup.
  while (
    end < text.length &&
    marks < maxMarks &&
    text.charCodeAt(end) >= 0x0300 &&
    (classAt(text, end) & MARK) !== 0
  ) {
    end += codePointLength(text, end);
    marks++;
  }
  return end;
}

/**
 * Whether the base at `start` is not a letter, digit or mark and a Bengali mark follows it
 * at `end`, as in `খ.া` or `খ া`. Nothing composes across that boundary, so the mark starts
 * a group and a Cluster of its own: separator joining (spec §5.6) sees it as a Word with
 * its own offset, and `clean()` keeps the separator.
 */
function detachesBengaliMark(text: string, start: number, end: number): boolean {
  const next = text.charCodeAt(end);
  return (
    next >= 0x0981 &&
    next <= 0x09fe &&
    (classAt(text, end) & MARK) !== 0 &&
    (classAt(text, start) & (LETTER | NUMBER | MARK)) === 0
  );
}
