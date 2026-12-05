// Lexicon: bn/allow
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Allowlist: only words that really collide with an Entry, because an Embedded Entry, suffix
// stripping or Bangla Folding would match them otherwise (spec §4.2). Innocent words that
// merely look risky go in test/false-positives/bn.txt instead.
export default [
  'ফাঁক', // gap: folding drops ঁ, giving ফাক
  'বাড়া', // to grow, to serve food: the key of বাঁড়া, as folding drops ঁ
  'গাড়', // bury: the key of গাঁড়, as folding drops ঁ
  'বালকে', // to the boy: বাল + -কে
  'বালকেরা', // the boys: বাল + -কে + -রা
  'বালকের', // the boy's: বাল + -কে + -র
] satisfies string[];
