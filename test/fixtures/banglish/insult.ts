// Fixtures: banglish/insult. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  shala: ['shala tui', 'shalar pola'],
  haramzada: ['haramzada kothakar', 'haramzadi'],
  harami: ['harami polapan'],
  haramkhor: ['haramkhor neta'],
  bokachoda: ['bokachoda naki', 'bokachod kothakar'],
  madarchod: ['madarchod', 'madarchodgula sob'],
  bainchod: ['bainchod', 'behenchod'],
  'khankir pola': ['khankir pola', 'khankir chele bhag'],
  'chudir bhai': ['ei chudir bhai', 'chudirbhai'],
  'tor mare chudi': ['tor mare chudi', 'tor maa re chudi'],
  'kuttar baccha': ['kuttar baccha kothakar'],
  'shuorer baccha': ['shuorer baccha'],
  gandu: ['gandu naki tui'],
  kutta: ['kutta kothakar', 'kutti ekta', 'kuttir moto'],
  abal: ['abal naki', 'abaler moto'],
  tokai: ['tokai polapan'],
  lengra: ['lengra kothakar'],
} satisfies Record<string, readonly string[]>;
