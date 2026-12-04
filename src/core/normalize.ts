export interface Normalized {
  /** NFKC-normalized, lowercased text with invisible characters removed. */
  norm: string;
  /** For each UTF-16 unit of `norm`, the start of its source in the original input. */
  origStart: Int32Array;
  /** For each UTF-16 unit of `norm`, the exclusive end of its source in the original input. */
  origEnd: Int32Array;
}

const MARK = /\p{M}/u;
const INVISIBLE = /\u034F|[\u00AD\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;
/** Variation selectors are removed only inside words; on emoji they are kept. */
const VARIATION_SELECTOR = /[\uFE00-\uFE0F]/g;
const WORD_BASE = /^[\p{L}\p{N}]/u;

/** Offset-tracked normalization (spec §5.2). */
export function normalize(input: string): Normalized {
  let norm = '';
  const starts: number[] = [];
  const ends: number[] = [];
  /** Index in `norm` where the previous non-empty group's output begins. */
  let previousGroup = -1;
  /** Start of invisible text before the first visible group, to fold into that group. */
  let pendingStart = -1;
  let start = 0;
  while (start < input.length) {
    const end = groupEnd(input, start);
    let out = input.slice(start, end).normalize('NFKC').toLowerCase().replace(INVISIBLE, '');
    if (WORD_BASE.test(out)) out = out.replace(VARIATION_SELECTOR, '');
    if (out === '') {
      // An invisible group: its span joins the neighboring group.
      if (previousGroup >= 0) {
        for (let k = previousGroup; k < ends.length; k++) ends[k] = end;
      } else if (pendingStart < 0) {
        pendingStart = start;
      }
    } else {
      const groupStart = pendingStart >= 0 ? pendingStart : start;
      pendingStart = -1;
      previousGroup = norm.length;
      for (let k = 0; k < out.length; k++) {
        starts.push(groupStart);
        ends.push(end);
      }
      norm += out;
    }
    start = end;
  }
  return { norm, origStart: Int32Array.from(starts), origEnd: Int32Array.from(ends) };
}

/** End of the group at `start`: one code point plus every `\p{M}` code point after it. */
function groupEnd(input: string, start: number): number {
  let end = nextCodePoint(input, start);
  while (end < input.length) {
    const next = nextCodePoint(input, end);
    if (!MARK.test(input.slice(end, next))) break;
    end = next;
  }
  return end;
}

function nextCodePoint(input: string, index: number): number {
  return index + ((input.codePointAt(index) as number) > 0xffff ? 2 : 1);
}
