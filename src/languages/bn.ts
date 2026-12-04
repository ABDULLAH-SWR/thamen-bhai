import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import { banglaFold } from '../rules/bn/fold';
import { bnStackedSuffixLength, bnStems } from '../rules/bn/suffixes';

export const bn: LanguageModule = defineLanguage('bn', {
  entries: [],
  fold: banglaFold,
  stems: bnStems,
  stackedSuffixLength: bnStackedSuffixLength,
});
