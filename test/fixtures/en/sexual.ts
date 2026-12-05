// Fixtures: en/sexual. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  fuck: [
    'what the fuck is this',
    'f*ck off',
    'you fuckface',
    'fuk this traffic',
    'stop fucking around',
    'fvck this',
  ],
  cunt: ['he is a cunt', 'such a cuntish move'],
  cock: ['suck my cock'],
  cocksucker: ['shut up, cocksucker'],
  dick: ['dont be a dick', 'stop sending dick pics'],
  pussy: ['you are such a pussy'],
  slut: ['she called me a slut', 'slutty outfit'],
  whore: ['attention whore'],
  skank: ['what a skank'],
  blowjob: ['a blowjob joke'],
  handjob: ['handjob ad spam'],
  jizz: ['jizz everywhere'],
  dildo: ['you absolute dildo'],
  tits: ['nice tits', 'show me your titties'],
  boobs: ['send boobs', 'look at those boobies'],
  horny: ['horny singles near you'],
  wank: ['go wank somewhere else', 'he was wanking'],
  wtf: ['wtf is this'],
} satisfies Record<string, readonly string[]>;
