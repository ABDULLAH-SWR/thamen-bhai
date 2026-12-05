// Fixtures: en/bodily. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  shit: ['oh shit', 'this is shitty', 'sh1t happens'],
  bullshit: ['that is bullshit'],
  horseshit: ['pure horseshit'],
  ass: ['kick his ass', 'get your asses here'],
  arse: ['get off your arse'],
  piss: ['piss off', 'i am pissed'],
  crap: ['what a load of crap'],
  turd: ['you little turd'],
} satisfies Record<string, readonly string[]>;
