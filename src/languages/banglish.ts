import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import allow from '../lexicon/banglish/allow';
import bodily from '../lexicon/banglish/bodily';
import insult from '../lexicon/banglish/insult';
import religious from '../lexicon/banglish/religious';
import sexual from '../lexicon/banglish/sexual';
import slur from '../lexicon/banglish/slur';
import { phoneticFold } from '../rules/banglish/fold';
import { banglishStackedSuffixLength, banglishStems } from '../rules/banglish/suffixes';

export const banglish: LanguageModule = defineLanguage('banglish', {
  entries: [...sexual, ...slur, ...insult, ...religious, ...bodily],
  allow,
  fold: phoneticFold,
  stems: banglishStems,
  stackedSuffixLength: banglishStackedSuffixLength,
});
