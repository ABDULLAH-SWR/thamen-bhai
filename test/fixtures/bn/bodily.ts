// Fixtures: bn/bodily. Positive sentences keyed by Root: each must give a Match
// with that Root (spec §9.2). They live here so they never ship in the bundle (spec §4.1).
// Content warning: this file contains offensive language by design.

export default {
  বাল: ['বালের কথা বলিস না', 'বা ল'],
  গু: ['গু খা', 'গুয়ের মত খাবার', 'গুয়ে ভরা'],
  হোগা: ['হোগা মারা'],
  পোঁদ: ['পোঁদ মারা'],
  পুটকি: ['পুটকি মারা', 'পুটকির কাপড়'],
  গাঁড়: ['গাঁড় মারা', 'তোর গাঁড়'],
  ধোন: ['ধোন চোষ', 'ধোনের মতো কথা'],
  মুত: ['মুতের গন্ধ'],
  হাগা: ['হাগা পাইসে'],
} satisfies Record<string, readonly string[]>;
