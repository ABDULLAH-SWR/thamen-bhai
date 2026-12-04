const MARK = /\p{M}/u;
const PICTOGRAPH = /\p{Extended_Pictographic}/u;
const BENGALI_CONSONANT = /[\u0995-\u09B9\u09CE\u09DC\u09DD\u09DF\u09F0\u09F1]/;
const HASANTA = '\u09CD';
const ZWJ = '\u200D';
const ZWNJ = '\u200C';

/** Splits text into Clusters (spec §5.12), without Intl.Segmenter. */
export function clusters(text: string): string[] {
  const result: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = baseWithMarks(text, start);
    if (BENGALI_CONSONANT.test(codePointAt(text, start))) {
      end = joinConjuncts(text, end);
    }
    end = joinEmojiSequence(text, end);
    result.push(text.slice(start, end));
    start = end;
  }
  return result;
}

/** Extends a Bengali Cluster over `hasanta [ZWJ|ZWNJ] consonant marks*`, repeatedly. */
function joinConjuncts(text: string, end: number): number {
  for (;;) {
    if (text[end - 1] !== HASANTA) return end;
    let next = end;
    if (text[next] === ZWJ || text[next] === ZWNJ) next++;
    if (next >= text.length || !BENGALI_CONSONANT.test(text[next] as string)) return end;
    end = baseWithMarks(text, next);
  }
}

/** Extends a Cluster over `ZWJ pictograph marks*`, repeatedly. */
function joinEmojiSequence(text: string, end: number): number {
  while (
    text[end] === ZWJ &&
    end + 1 < text.length &&
    PICTOGRAPH.test(codePointAt(text, end + 1))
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
  let end = nextCodePoint(text, start);
  let marks = 0;
  while (end < text.length && marks < maxMarks && MARK.test(codePointAt(text, end))) {
    end = nextCodePoint(text, end);
    marks++;
  }
  return end;
}

function codePointAt(text: string, index: number): string {
  return text.slice(index, nextCodePoint(text, index));
}

function nextCodePoint(text: string, index: number): number {
  return index + ((text.codePointAt(index) as number) > 0xffff ? 2 : 1);
}
