// Fixtures: hinglish/sexual. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  lund: ['lund le', 'lauda lasun', 'loda', 'lawda', 'lavde', 'laude', 'abe lodu'],
  chut: ['teri chut'],
  chinal: ['chinal aurat', 'cheenal'],
  randi: ['randi ka', 'randiyon ka adda'],
  bhosda: ['bhosda', 'bhosdi'],
} satisfies Record<string, readonly string[]>;
