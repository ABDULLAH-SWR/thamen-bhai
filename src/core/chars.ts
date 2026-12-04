/**
 * Unicode classes of single code points, as the pipeline's regexes see them. Testing a
 * regex per character dominated `find`, so each BMP code unit is classified once and the
 * answer cached in a table; code points outside the BMP (mostly emoji) are rare and are
 * tested directly. Lone surrogates have no class, exactly as with `/u` regexes.
 */

/** `\s` */
export const SPACE = 1;
/** `\p{Script=Bengali}` */
export const BENGALI = 2;
/** `\p{M}` */
export const MARK = 4;
/** `\p{L}` */
export const LETTER = 8;
/** `\p{N}` */
export const NUMBER = 16;
/** A Latin letter: `(?=\p{L})\p{Script=Latin}` */
export const LATIN = 32;

const KNOWN = 128;
const RE_SPACE = /\s/u;
const RE_BENGALI = /\p{Script=Bengali}/u;
const RE_MARK = /\p{M}/u;
const RE_LETTER = /\p{L}/u;
const RE_NUMBER = /\p{N}/u;
const RE_LATIN = /\p{Script=Latin}/u;

/** Classes of each BMP code unit, filled on first use; KNOWN marks a filled slot. */
const table = new Uint8Array(0x10000);

function compute(character: string): number {
  let flags = 0;
  if (RE_SPACE.test(character)) flags |= SPACE;
  if (RE_BENGALI.test(character)) flags |= BENGALI;
  if (RE_MARK.test(character)) flags |= MARK;
  if (RE_LETTER.test(character)) {
    flags |= LETTER;
    if (RE_LATIN.test(character)) flags |= LATIN;
  }
  if (RE_NUMBER.test(character)) flags |= NUMBER;
  return flags;
}

/** The classes of one code point (or of one lone surrogate, which has none). */
export function classOf(codePoint: number): number {
  if (codePoint > 0xffff) return compute(String.fromCodePoint(codePoint));
  let flags = table[codePoint] as number;
  if (flags === 0) {
    flags = compute(String.fromCharCode(codePoint)) | KNOWN;
    table[codePoint] = flags;
  }
  return flags & ~KNOWN;
}

/** The classes of the code point that starts at `index`. */
export function classAt(text: string, index: number): number {
  return classOf(text.codePointAt(index) as number);
}

/** UTF-16 length of the code point that starts at `index`. */
export function codePointLength(text: string, index: number): number {
  return (text.codePointAt(index) as number) > 0xffff ? 2 : 1;
}
