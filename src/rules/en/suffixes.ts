import {
  createStemmer,
  type Stemmer,
  type SuffixRules,
  stackedSuffixLength,
} from '../../core/suffix';

/** After these suffixes, a stem ending in a doubled consonant is also tried undoubled. */
const UNDOUBLE_AFTER: ReadonlySet<string> = new Set(['ing', 'ed', 'er', 'ers', 'in', 'y']);
const DOUBLED_CONSONANT = /([b-df-hj-np-tv-z])\1$/;

/** English suffix rules (spec §5.7). */
const EN_SUFFIXES: SuffixRules = {
  suffixes: ['ers', 'ing', ['ies', 'y'], 'es', 'ed', 'er', 'in', 's', 'y'],
  isLongEnough: (stem) => stem.length >= 3,
  alternatives: (stem, suffix) =>
    UNDOUBLE_AFTER.has(suffix) && DOUBLED_CONSONANT.test(stem) ? [stem.slice(0, -1)] : [],
};

/** Stems of an English Candidate, fewest stripped suffixes first, until `visit` returns `true`. */
export const enStems: Stemmer = createStemmer(EN_SUFFIXES);

/** The largest total length of en suffixes stacked on one Candidate (spec §5.6). */
export const enStackedSuffixLength = stackedSuffixLength(EN_SUFFIXES);
