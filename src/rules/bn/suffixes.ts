import { hasClusters as importedHasClusters } from '../../core/cluster';
import { normalize } from '../../core/normalize';
import {
  createStemmer,
  type Stemmer,
  type SuffixRules,
  stackedSuffixLength,
} from '../../core/suffix';
import { banglaFold } from './fold';

/**
 * Module-local copies of imported bindings used once per stem. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const hasClusters = importedHasClusters;

const RA = 'র';
/** Independent vowels and dependent vowel signs (hasanta U+09CD is not a vowel). */
const ENDS_IN_VOWEL = /[অ-ঔৠৡা-ৌৗৢৣ]$/;

/**
 * Bangla suffix rules (spec §5.8), longest first. They work on normalized, folded code
 * points, not Clusters, because `-ের` puts a vowel sign on the stem's final consonant.
 */
const BN_SUFFIXES: SuffixRules = {
  suffixes: ['গুলোর', 'গুলো', 'য়ের', 'দের', 'ের', 'টা', 'টি', 'কে', 'রে', 'রা', RA].map((suffix) =>
    banglaFold(normalize(suffix).norm),
  ),
  // -র is stripped only from a stem that ends in a vowel (`মাগির` → `মাগি`).
  canStrip: (stem, suffix) => suffix !== RA || ENDS_IN_VOWEL.test(stem),
  // At least 2 Clusters must remain, counted after stripping.
  isLongEnough: (stem) => hasClusters(stem, 2),
};

/** Stems of a folded Bangla Candidate, fewest stripped suffixes first, until `visit` returns `true`. */
export const bnStems: Stemmer = createStemmer(BN_SUFFIXES);

/** The largest total length of bn suffixes stacked on one Candidate (spec §5.6). */
export const bnStackedSuffixLength = stackedSuffixLength(BN_SUFFIXES);
