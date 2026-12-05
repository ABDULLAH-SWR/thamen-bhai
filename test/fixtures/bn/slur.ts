// Fixtures: bn/slur. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  চিংকু: ['চিংকু বলে ডাকিস না'],
  মালাউন: ['মালাউনের দল'],
  কাটুয়া: ['কাটুয়া'],
  কাটমোল্লা: ['কাটমোল্লার দল'],
} satisfies Record<string, readonly string[]>;
