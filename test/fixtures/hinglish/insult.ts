// Fixtures: hinglish/insult. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  bhadwa: ['bhadwa saala', 'bhadva', 'badwe log'],
  madarchod: ['madarchod', 'maderchod'],
  behenchod: ['behenchod', 'bhenchod', 'benchod', 'bhencho'],
  'maa ki chut': ['maa ki chut', 'teri maa ki chut'],
  bkl: ['bkl kya kar raha'],
  mkc: ['mkc yaar'],
  tmkc: ['tmkc'],
  bsdk: ['bsdk', 'bhosdike'],
  kamina: ['kamina', 'kameena dost', 'kamine log', 'kaminon ka'],
  jhatu: ['jhatu', 'jhaatu'],
  harami: ['harami'],
  haramkhor: ['haramkhor'],
  chutiya: ['chutiya hai', 'chutiye', 'chutiyon ka'],
  'suar ki aulad': ['suar ki aulad', 'suar ka bachcha'],
  'kutte ki aulad': ['kutte ki aulad'],
  bakchod: ['bakchod insaan', 'bakchodi mat kar'],
  'ullu ka pattha': ['ullu ka pattha'],
} satisfies Record<string, readonly string[]>;
