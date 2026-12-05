import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import allow from '../lexicon/en/allow';
import bodily from '../lexicon/en/bodily';
import insult from '../lexicon/en/insult';
import religious from '../lexicon/en/religious';
import sexual from '../lexicon/en/sexual';
import slur from '../lexicon/en/slur';
import { enStackedSuffixLength, enStems } from '../rules/en/suffixes';

export const en: LanguageModule = defineLanguage('en', {
  entries: [...sexual, ...slur, ...insult, ...religious, ...bodily],
  allow,
  stems: enStems,
  stackedSuffixLength: enStackedSuffixLength,
});
