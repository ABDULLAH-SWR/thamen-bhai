// Fixtures: en/slur. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  nigger: ['he used the word nigger'],
  nigga: ['wassup nigga'],
  faggot: ['you faggot'],
  paki: ['go home paki'],
  kike: ['called him a kike'],
  gook: ['a racist yelled gook'],
  wetback: ['wetback is a slur'],
  tranny: ['tranny jokes are not funny'],
  retard: ['you retard', 'that is so retarded'],
  'christ killer': ['they shouted christ killer at him'],
} satisfies Record<string, readonly string[]>;
