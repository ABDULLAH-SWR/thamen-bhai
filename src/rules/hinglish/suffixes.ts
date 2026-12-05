import {
  createStemmer,
  type Stemmer,
  type SuffixRules,
  stackedSuffixLength,
} from '../../core/suffix';

/**
 * Hinglish suffix rules (spec §5.7a), written already folded like index keys. Masculine
 * `-a` nouns take the oblique `-e`, the oblique plural `-on` and the vocative plural `-o`;
 * `-i` nouns take `-iyon`. There is deliberately no feminine `-i → -a` rule: `kamini` is a
 * Bangla given name and a flower, never `kamina`.
 */
const HINGLISH_SUFFIXES: SuffixRules = {
  suffixes: [['iyon', 'i'], ['on', 'a'], 'on', ['e', 'a'], ['o', 'a']],
  isLongEnough: (stem) => stem.length >= 3,
};

/** Stems of a folded Hinglish Candidate, fewest stripped suffixes first, until `visit` returns `true`. */
export const hinglishStems: Stemmer = createStemmer(HINGLISH_SUFFIXES);

/** The largest total length of hinglish suffixes stacked on one Candidate (spec §5.6). */
export const hinglishStackedSuffixLength = stackedSuffixLength(HINGLISH_SUFFIXES);
