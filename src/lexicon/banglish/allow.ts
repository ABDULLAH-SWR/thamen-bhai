// Lexicon: banglish/allow
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Allowlist: only words that really collide with an Entry, because an Embedded Entry, suffix
// stripping or Phonetic Folding would match them otherwise (spec §4.2). Innocent words that
// merely look risky go in test/false-positives/banglish.txt instead.
export default [
  'balti', // bucket: bal + -ti
  'ball', // English ball: the doubled consonant folds, giving bal
  'baller', // English baller: folds to baler, bal + -er
  'balder', // English balder: bal + -der
  'goo', // English goo: oo folds to u, giving gu
  'coda', // English coda folds to the key of choda
  'maggi', // Maggi noodles: the doubled consonant folds, giving magi
  'kuti', // piece, as in kuti kuti: the key of kutti
  'kutir', // cottage: kuti + -r
] satisfies string[];
