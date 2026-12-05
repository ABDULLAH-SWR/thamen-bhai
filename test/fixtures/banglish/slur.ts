// Fixtures: banglish/slur. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  chinku: ['chinku bole dakis na'],
  malaun: ['malaun gula', 'maloun'],
  katua: ['katua gula bhag'],
  katmolla: ['katmolla der kotha'],
} satisfies Record<string, readonly string[]>;
