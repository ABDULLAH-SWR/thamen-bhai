import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import { enStackedSuffixLength, enStems } from '../rules/en/suffixes';

export const en: LanguageModule = defineLanguage('en', {
  entries: [],
  stems: enStems,
  stackedSuffixLength: enStackedSuffixLength,
});
