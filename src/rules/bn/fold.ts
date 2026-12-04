/**
 * Bangla Folding: merges Bengali spellings that people commonly confuse (spec §5.8).
 * `ী→ি ূ→ু শ→স ষ→স ণ→ন`, bare `য→জ`, drop `ঁ`, `ৎ→ত্`. A bare য is one not followed by
 * nukta, so a decomposed য় keeps its nukta (spec §5.2). One pass over the units, with no
 * copy when nothing folds.
 */
export function banglaFold(text: string): string {
  let result = '';
  let copied = 0;
  for (let i = 0; i < text.length; i++) {
    const folded = foldUnit(text.charCodeAt(i), text.charCodeAt(i + 1));
    if (folded === undefined) continue;
    result += text.slice(copied, i) + folded;
    copied = i + 1;
  }
  return copied === 0 ? text : result + text.slice(copied);
}

function foldUnit(unit: number, next: number): string | undefined {
  switch (unit) {
    case 0x09c0: // ী
      return '\u09bf'; // ি
    case 0x09c2: // ূ
      return '\u09c1'; // ু
    case 0x09b6: // শ
    case 0x09b7: // ষ
      return '\u09b8'; // স
    case 0x09a3: // ণ
      return '\u09a8'; // ন
    case 0x09af: // য, unless nukta follows
      return next === 0x09bc ? undefined : '\u099c'; // জ
    case 0x0981: // ঁ
      return '';
    case 0x09ce: // ৎ
      return '\u09a4\u09cd'; // ত্
    default:
      return undefined;
  }
}
