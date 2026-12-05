// Lexicon: en/allow
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Allowlist: only words that really collide with an Entry, because an Embedded Entry or
// suffix stripping would match them otherwise (spec §4.2). Innocent words that merely look
// risky go in test/false-positives/en.txt instead.
export default [
  'scunthorpe', // Embedded cunt
] satisfies string[];
