// Fixtures: banglish/bodily. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  bal: ['baler kotha bolis na', 'baal', 'b.a.l.e.r'],
  gu: ['gu kha'],
  hoga: ['hoga mara'],
  heda: ['hedar kotha'],
  haga: ['haga lagse'],
  putki: ['putki mara', 'putkir kapor'],
} satisfies Record<string, readonly string[]>;
