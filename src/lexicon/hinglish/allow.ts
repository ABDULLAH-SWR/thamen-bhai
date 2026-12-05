// Lexicon: hinglish/allow
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Allowlist: only words that really collide with an Entry, because suffix stripping or
// Hinglish Phonetic Folding would match them otherwise (spec §4.2). Innocent words that
// merely look risky go in test/false-positives/hinglish.txt instead.
export default [
  'cut', // English cut folds to the key of chut
  'lode', // English lode: loda + -e
  'tatty', // English tatty: the doubled consonant and final y fold, giving tatti
  'randy', // English randy: final y folds to i, giving randi
] satisfies string[];
