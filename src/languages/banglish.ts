import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import { phoneticFold } from '../rules/banglish/fold';
import { banglishStackedSuffixLength, banglishStems } from '../rules/banglish/suffixes';

export const banglish: LanguageModule = defineLanguage('banglish', {
  entries: [],
  fold: phoneticFold,
  stems: banglishStems,
  stackedSuffixLength: banglishStackedSuffixLength,
});
