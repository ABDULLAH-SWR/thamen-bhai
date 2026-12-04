import { baseWithMarks } from './cluster';

export interface Normalized {
  /** NFKC-normalized, lowercased text with invisible characters removed. */
  norm: string;
  /** For each UTF-16 unit of `norm`, the start of its source in the original input. */
  origStart: Int32Array;
  /** For each UTF-16 unit of `norm`, the exclusive end of its source in the original input. */
  origEnd: Int32Array;
}

const INVISIBLE = /\u034F|[\u00AD\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;
/** Variation selectors are removed only inside words; on emoji they are kept. */
const VARIATION_SELECTOR = /[\uFE00-\uFE0F]/g;
const WORD_BASE = /^[\p{L}\p{N}]/u;
/**
 * Marks per group, as in Unicode's Stream-Safe Text Format (UAX #15). NFKC reorders the marks
 * of a group in time that grows with the square of their number, so a longer run is split as
 * if a CGJ stood after every 30 marks. This keeps normalization linear (ADR-0004).
 */
const MAX_GROUP_MARKS = 30;

/** Offset-tracked normalization (spec §5.2). */
export function normalize(input: string): Normalized {
  let norm = '';
  const starts: number[] = [];
  const ends: number[] = [];
  /**
   * End in the input of the last non-empty group, extended over invisible groups after it.
   * Its units get their `ends` only once the next non-empty group starts, so each invisible
   * group costs O(1) however long the group before it is (ADR-0004).
   */
  let previousEnd = -1;
  const settleEnds = (): void => {
    while (ends.length < starts.length) ends.push(previousEnd);
  };
  /** Start of invisible text before the first visible group, to fold into that group. */
  let pendingStart = -1;
  let start = 0;
  while (start < input.length) {
    const end = baseWithMarks(input, start, MAX_GROUP_MARKS);
    let out = input.slice(start, end).normalize('NFKC').toLowerCase().replace(INVISIBLE, '');
    if (WORD_BASE.test(out)) out = out.replace(VARIATION_SELECTOR, '');
    if (out === '') {
      // An invisible group: its span joins the neighboring group.
      if (previousEnd >= 0) {
        previousEnd = end;
      } else if (pendingStart < 0) {
        pendingStart = start;
      }
    } else {
      settleEnds();
      const groupStart = pendingStart >= 0 ? pendingStart : start;
      pendingStart = -1;
      previousEnd = end;
      for (let k = 0; k < out.length; k++) starts.push(groupStart);
      norm += out;
    }
    start = end;
  }
  settleEnds();
  return { norm, origStart: Int32Array.from(starts), origEnd: Int32Array.from(ends) };
}
