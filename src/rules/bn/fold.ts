/** Single code points that people commonly confuse, mapped to one spelling (spec §5.8). */
const FOLDS: Readonly<Record<string, string>> = {
  'ী': 'ি', // ী → ি
  'ূ': 'ু', // ূ → ু
  শ: 'স', // শ → স
  ষ: 'স', // ষ → স
  ণ: 'ন', // ণ → ন
  য: 'জ', // bare য → জ
  'ঁ': '', // drop ঁ
  ৎ: 'ত্', // ৎ → ত্
};

/** A bare য is one not followed by nukta, so a decomposed য় keeps its nukta (spec §5.2). */
const FOLDABLE = /[ীূশষণঁৎ]|য(?!়)/g;

/** Bangla Folding: merges Bengali spellings that people commonly confuse (spec §5.8). */
export function banglaFold(text: string): string {
  return text.replace(FOLDABLE, (unit) => FOLDS[unit] as string);
}
