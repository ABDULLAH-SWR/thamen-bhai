import { defineLanguage } from '../core/language';
import type { LanguageModule } from '../core/types';
import allow from '../lexicon/hinglish/allow';
import bodily from '../lexicon/hinglish/bodily';
import insult from '../lexicon/hinglish/insult';
import religious from '../lexicon/hinglish/religious';
import sexual from '../lexicon/hinglish/sexual';
import slur from '../lexicon/hinglish/slur';
import { hinglishFold } from '../rules/hinglish/fold';
import { hinglishStackedSuffixLength, hinglishStems } from '../rules/hinglish/suffixes';

export const hinglish: LanguageModule = defineLanguage('hinglish', {
  entries: [...sexual, ...slur, ...insult, ...religious, ...bodily],
  allow,
  fold: hinglishFold,
  stems: hinglishStems,
  stackedSuffixLength: hinglishStackedSuffixLength,
});
