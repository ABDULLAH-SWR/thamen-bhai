// Fixtures: en/religious. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  damn: ['damn it', 'dammit, not again'],
  goddamn: ['goddamn traffic', 'goddammit'],
  'jesus fucking christ': ['jesus fucking christ, really?'],
  'christ killer': ['they shouted christ killer at him'],
} satisfies Record<string, readonly string[]>;
