/** Lowercase Cyrillic and Greek letters that look like Latin letters (spec §5.4). */
const LOOKALIKES: Readonly<Record<string, string>> = {
  // Cyrillic
  '\u0430': 'a',
  '\u0432': 'b',
  '\u0435': 'e',
  '\u043A': 'k',
  '\u043C': 'm',
  '\u043D': 'h',
  '\u043E': 'o',
  '\u0440': 'p',
  '\u0441': 'c',
  '\u0442': 't',
  '\u0443': 'y',
  '\u0445': 'x',
  '\u0455': 's',
  '\u0456': 'i',
  '\u0458': 'j',
  '\u04BB': 'h',
  '\u04CF': 'l',
  '\u0501': 'd',
  '\u051B': 'q',
  '\u051D': 'w',
  // Greek
  '\u03B1': 'a',
  '\u03B2': 'b',
  '\u03B5': 'e',
  '\u03B7': 'n',
  '\u03B9': 'i',
  '\u03BA': 'k',
  '\u03BD': 'v',
  '\u03BF': 'o',
  '\u03C1': 'p',
  '\u03C4': 't',
  '\u03C5': 'u',
  '\u03C7': 'x',
};

const LATIN_LETTER = /(?=\p{L})\p{Script=Latin}/u;
const LETTER = /\p{L}/u;

/**
 * Folds lookalike letters in a non-Bengali Segment to Latin, but only when the Segment's
 * Latin letters strictly outnumber its other letters, so real Russian or Greek text is
 * never touched. Each replacement is one UTF-16 unit for one, so offsets are unchanged.
 */
export function foldLookalikes(segment: string): string {
  if (!hasLookalike(segment)) return segment;
  let latin = 0;
  let other = 0;
  for (const unit of segment) {
    if (LATIN_LETTER.test(unit)) latin++;
    else if (LETTER.test(unit)) other++;
  }
  if (latin <= other) return segment;
  let result = '';
  for (const unit of segment) result += LOOKALIKES[unit] ?? unit;
  return result;
}

/** Whether any unit is in the table, which spans U+03B1–U+051D; most Segments have none. */
function hasLookalike(segment: string): boolean {
  for (let i = 0; i < segment.length; i++) {
    const unit = segment.charCodeAt(i);
    if (unit >= 0x03b1 && unit <= 0x051d && LOOKALIKES[segment[i] as string] !== undefined) {
      return true;
    }
  }
  return false;
}
