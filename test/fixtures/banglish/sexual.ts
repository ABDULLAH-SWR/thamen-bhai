// Fixtures: banglish/sexual. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  choda: ['tore choda dibo', 'chuda khaisos'],
  chudi: ['tore chudi', 'chudsi tore', 'chudir pola'],
  chodachudi: ['ki chodachudi shuru korsos'],
  khanki: ['oi khanki', 'khankimagi kothakar'],
  magi: ['magi ta ke dekh', 'magir moto kotha'],
  beshya: ['beshya kothakar', 'bessha'],
  bhoda: ['tor bhoda', 'voda'],
  chutmarani: ['chutmarani kothakar'],
  gudmarani: ['gudmarani magi'],
  rendi: ['rendi kothakar'],
} satisfies Record<string, readonly string[]>;
