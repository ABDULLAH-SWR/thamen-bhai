// Fixtures: banglish/slur. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  chinku: ['chinku bole dakis na'],
  lengra: ['lengra kothakar'],
  tokai: ['tokai polapan'],
} satisfies Record<string, readonly string[]>;
