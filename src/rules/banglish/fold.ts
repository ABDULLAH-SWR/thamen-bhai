/**
 * Phonetic Folding: merges Banglish spellings that sound the same, left to right (spec §5.7).
 * Multi-letter rules first: `aa→a ee→i ii→i oo→u uu→u sh→s ch→c kh→k ph→f bh→v`; then `z→j q→k w→u`
 * and word-final `y→i`; then any doubled consonant → single. Every rule writes one letter,
 * so a consonant equal to the letter just written is the doubled-consonant rule.
 */
export function phoneticFold(text: string): string {
  let result = '';
  /** text[copied, i) is unchanged and not yet in `result`, so most text is copied in slices. */
  let copied = 0;
  let last = -1;
  let i = 0;
  while (i < text.length) {
    const unit = text.charCodeAt(i);
    let out = unit;
    let width = 1;
    if (unit < 0x80) {
      const second = PAIR_SECOND[unit] as number;
      if (second !== 0 && text.charCodeAt(i + 1) === second) {
        out = PAIR_FOLDED[unit] as number;
        width = 2;
      } else if (SINGLE[unit] !== 0) {
        out = SINGLE[unit] as number;
      } else if (unit === Y && i === text.length - 1) {
        out = I;
      }
    }
    const doubled = out === last && isConsonant(out);
    if (width === 1 && out === unit && !doubled) {
      last = out;
      i++;
      continue;
    }
    result += text.slice(copied, i);
    if (!doubled) {
      result += String.fromCharCode(out);
      last = out;
    }
    i += width;
    copied = i;
  }
  return copied === 0 ? text : result + text.slice(copied);
}

const Y = 0x79;
const I = 0x69;

/** For the first letter of `aa ee ii oo uu sh ch kh ph bh`: the second letter, and the fold. */
const PAIR_SECOND = letterTable({
  a: 'a',
  e: 'e',
  i: 'i',
  o: 'o',
  u: 'u',
  s: 'h',
  c: 'h',
  k: 'h',
  p: 'h',
  b: 'h',
});
const PAIR_FOLDED = letterTable({
  a: 'a',
  e: 'i',
  i: 'i',
  o: 'u',
  u: 'u',
  s: 's',
  c: 'c',
  k: 'k',
  p: 'f',
  b: 'v',
});
/** `z→j q→k w→u` */
const SINGLE = letterTable({ z: 'j', q: 'k', w: 'u' });

/** A table from an ASCII letter to another; 0 where there is none. */
function letterTable(letters: Readonly<Record<string, string>>): Uint8Array {
  const table = new Uint8Array(0x80);
  for (const [from, to] of Object.entries(letters)) table[from.charCodeAt(0)] = to.charCodeAt(0);
  return table;
}

/** `[b-df-hj-np-tv-z]` */
function isConsonant(unit: number): boolean {
  return (
    unit >= 0x62 && unit <= 0x7a && unit !== 0x65 && unit !== 0x69 && unit !== 0x6f && unit !== 0x75
  );
}
