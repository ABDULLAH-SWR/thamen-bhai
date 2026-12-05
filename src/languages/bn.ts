import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import allow from '../lexicon/bn/allow';
import bodily from '../lexicon/bn/bodily';
import insult from '../lexicon/bn/insult';
import religious from '../lexicon/bn/religious';
import sexual from '../lexicon/bn/sexual';
import slur from '../lexicon/bn/slur';
import { banglaFold } from '../rules/bn/fold';
import { bnStackedSuffixLength, bnStems } from '../rules/bn/suffixes';

export const bn: LanguageModule = defineLanguage('bn', {
  entries: [...sexual, ...slur, ...insult, ...religious, ...bodily],
  allow,
  fold: banglaFold,
  stems: bnStems,
  stackedSuffixLength: bnStackedSuffixLength,
});
