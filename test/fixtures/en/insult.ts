// Fixtures: en/insult. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  motherfucker: ['you motherfucker', 'shut up mofo'],
  bitch: ['stop being a bitch', 'quit bitching', 'btch'],
  stfu: ['stfu already'],
  'son of a bitch': ['that son of a bitch lied'],
  bastard: ['you lying bastard'],
  asshole: ['what an asshole', 'arsehole driver'],
  asswipe: ['listen asswipe'],
  dickhead: ['dickhead move'],
  shithead: ['shut up shithead'],
  dipshit: ['you dipshit'],
  dumbass: ['dumbass question'],
  jackass: ['quit acting like a jackass'],
  douchebag: ['total douchebag'],
  scumbag: ['scumbag landlord'],
  twat: ['silly twat'],
  wanker: ['what a wanker'],
  prick: ['arrogant prick'],
} satisfies Record<string, readonly string[]>;
