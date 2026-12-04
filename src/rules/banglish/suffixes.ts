import {
  createStemmer,
  type Stemmer,
  type SuffixRules,
  stackedSuffixLength,
} from '../../core/suffix';
import { phoneticFold } from './fold';

/** Banglish suffix rules (spec §5.7), folded like index keys. */
const BANGLISH_SUFFIXES: SuffixRules = {
  suffixes: ['gulo', 'gula', 'der', 'er', 'ta', 'ti', 'ke', 're', 'ra', 'r'].map(phoneticFold),
  // -r is stripped only from a stem that ends in a vowel (`magir` → `magi`).
  canStrip: (stem, suffix) => suffix !== 'r' || /[aeiou]$/.test(stem),
  isLongEnough: (stem) => stem.length >= 3,
};

/** Stems of a folded Banglish Candidate, fewest stripped suffixes first, until `visit` returns `true`. */
export const banglishStems: Stemmer = createStemmer(BANGLISH_SUFFIXES);

/** The largest total length of banglish suffixes stacked on one Candidate (spec §5.6). */
export const banglishStackedSuffixLength = stackedSuffixLength(BANGLISH_SUFFIXES);
