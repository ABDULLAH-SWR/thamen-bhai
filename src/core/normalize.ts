import { classAt as importedClassAt, LATIN as importedLatin, MARK as importedMark } from './chars';
import { baseWithMarks as importedBaseWithMarks } from './cluster';

/**
 * Module-local copies of imported bindings used once per character. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const classAt = importedClassAt;
const LATIN = importedLatin;
const MARK = importedMark;
const baseWithMarks = importedBaseWithMarks;

export interface Normalized {
  /** NFKC-normalized, lowercased text with invisible characters removed. */
  norm: string;
  /** For each UTF-16 unit of `norm`, the start of its source in the original input. */
  origStart: Int32Array;
  /** For each UTF-16 unit of `norm`, the exclusive end of its source in the original input. */
  origEnd: Int32Array;
}

const INVISIBLE = /͏|[­​-‍⁠﻿‪-‮⁦-⁩]/g;
/** Variation selectors are removed only inside words; on emoji they are kept. */
const VARIATION_SELECTOR = /[︀-️]/g;
const WORD_BASE = /^[\p{L}\p{N}]/u;
/** A group whose base is a Latin letter. */
const LATIN_BASE = /^(?=\p{L})\p{Script=Latin}/u;
const NON_ASCII = /[^\0-\x7f]/;
const MARKS = /\p{M}/gu;
/**
 * Marks per group, as in Unicode's Stream-Safe Text Format (UAX #15). NFKC reorders the marks
 * of a group in time that grows with the square of their number, so a longer run is split as
 * if a CGJ stood after every 30 marks. This keeps normalization linear (ADR-0004).
 */
const MAX_GROUP_MARKS = 30;

/**
 * Normalized forms of recent non-ASCII groups. A group is normalized on its own, so its
 * form never depends on context; text repeats few distinct groups, and a lookup costs far
 * less than NFKC. Clearing the cache when full keeps memory bounded and the cost per group
 * O(1) amortized (ADR-0004).
 */
const groupCache = new Map<string, string>();
const GROUP_CACHE_LIMIT = 4096;

function normalizeGroup(group: string): string {
  let out = groupCache.get(group);
  if (out === undefined) {
    out = group.normalize('NFKC').toLowerCase().replace(INVISIBLE, '');
    if (WORD_BASE.test(out)) out = out.replace(VARIATION_SELECTOR, '');
    // A Latin letter loses its diacritics: `ö` → `o`, `f̸` → `f`. Bengali groups keep theirs.
    if (NON_ASCII.test(out) && LATIN_BASE.test(out)) {
      out = out.normalize('NFD').replace(MARKS, '');
    }
    if (groupCache.size >= GROUP_CACHE_LIMIT) groupCache.clear();
    groupCache.set(group, out);
  }
  return out;
}

/** Whether a mark starts at `index` (no mark is below U+0300). */
function startsMark(input: string, index: number): boolean {
  return input.charCodeAt(index) >= 0x0300 && (classAt(input, index) & MARK) !== 0;
}

/** Offset-tracked normalization (spec §5.2). */
export function normalize(input: string): Normalized {
  const length = input.length;
  let starts = new Int32Array(length + 8);
  let ends = new Int32Array(length + 8);
  /** Units of `norm` written so far. */
  let size = 0;
  /**
   * Units before `settled` have their `ends`. The units of the last non-empty group get
   * theirs only once the next non-empty group starts, extended over invisible groups after
   * it, so each invisible group costs O(1) however long the group before it is (ADR-0004).
   */
  let settled = 0;
  let previousEnd = -1;
  /** Start of invisible text before the first visible group, to fold into that group. */
  let pendingStart = -1;
  let norm = '';
  /** Start of a run of single-unit ASCII groups, copied into `norm` at once. */
  let asciiFrom = -1;
  let start = 0;
  while (start < length) {
    let end: number;
    let units: number;
    if (input.charCodeAt(start) < 0x80 && (start + 1 === length || !startsMark(input, start + 1))) {
      // An ASCII character without marks: NFKC keeps it, and it is never invisible.
      end = start + 1;
      units = 1;
      if (asciiFrom < 0) asciiFrom = start;
    } else {
      if (asciiFrom >= 0) {
        norm += input.slice(asciiFrom, start).toLowerCase();
        asciiFrom = -1;
      }
      end = baseWithMarks(input, start, MAX_GROUP_MARKS);
      let out = normalizeGroup(input.slice(start, end));
      // A group without a base continues a run of more than MAX_GROUP_MARKS marks. After a
      // Latin letter those marks are dropped too, as normalizeGroup dropped the first ones.
      if (start > 0 && startsMark(input, start) && endsWithLatin(norm)) out = '';
      if (out === '') {
        // An invisible group: its span joins the neighboring group.
        if (previousEnd >= 0) {
          previousEnd = end;
        } else if (pendingStart < 0) {
          pendingStart = start;
        }
        start = end;
        continue;
      }
      norm += out;
      units = out.length;
    }
    if (size + units > starts.length) {
      const capacity = Math.max(starts.length * 2, size + units);
      starts = grow(starts, capacity);
      ends = grow(ends, capacity);
    }
    // Plain loops: a group has few units, and fill() costs a builtin call per group.
    for (let k = settled; k < size; k++) ends[k] = previousEnd;
    settled = size;
    const groupStart = pendingStart >= 0 ? pendingStart : start;
    for (let k = 0; k < units; k++) starts[size + k] = groupStart;
    size += units;
    pendingStart = -1;
    previousEnd = end;
    start = end;
  }
  if (asciiFrom >= 0) norm += input.slice(asciiFrom).toLowerCase();
  ends.fill(previousEnd, settled, size);
  return { norm, origStart: starts.slice(0, size), origEnd: ends.slice(0, size) };
}

/** Whether the last unit of `text` is a Latin letter. */
function endsWithLatin(text: string): boolean {
  return text.length > 0 && (classAt(text, text.length - 1) & LATIN) !== 0;
}

function grow(array: Int32Array, capacity: number): Int32Array<ArrayBuffer> {
  const grown = new Int32Array(capacity);
  grown.set(array);
  return grown;
}
