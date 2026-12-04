/** Letter groups that sound the same, longest first (spec §5.7). */
const FOLDS: readonly (readonly [string, string])[] = [
  ['aa', 'a'],
  ['ee', 'i'],
  ['oo', 'u'],
  ['sh', 's'],
  ['ch', 'c'],
  ['kh', 'k'],
  ['ph', 'f'],
  ['bh', 'v'],
  ['z', 'j'],
  ['q', 'k'],
  ['w', 'u'],
];

const DOUBLED_CONSONANT = /([b-df-hj-np-tv-z])\1+/g;

/** Phonetic Folding: merges Banglish spellings that sound the same, left to right. */
export function phoneticFold(text: string): string {
  let result = '';
  let i = 0;
  outer: while (i < text.length) {
    for (const [from, to] of FOLDS) {
      if (text.startsWith(from, i)) {
        result += to;
        i += from.length;
        continue outer;
      }
    }
    result += text[i] === 'y' && i === text.length - 1 ? 'i' : text[i];
    i++;
  }
  return result.replace(DOUBLED_CONSONANT, '$1');
}
