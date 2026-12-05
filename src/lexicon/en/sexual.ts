// Lexicon: en/sexual
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'fuck',
    variants: ['fuk', 'fck', 'fuq', 'fukk', 'phuck', 'fcuk', 'fvck'],
    severity: 'severe',
    category: 'sexual',
    embedded: true,
    note: 'Embedded: catches fuckface, fuckwit, clusterfuck without listing them.',
  },
  {
    root: 'cunt',
    severity: 'severe',
    category: 'sexual',
    embedded: true,
    note: 'Embedded; Scunthorpe is the one real collision and is on allow.ts.',
  },
  {
    root: 'cock',
    variants: ['cocks'],
    severity: 'moderate',
    category: 'sexual',
    suffixes: false,
    note: 'No suffixes: cocky, cocked and cocking are everyday words.',
  },
  { root: 'cocksucker', severity: 'severe', category: 'sexual' },
  {
    root: 'dick',
    severity: 'moderate',
    category: 'sexual',
    note: 'Whole word only, so Dickens and Dickinson stay clean. Dick as a given name still matches.',
  },
  { root: 'pussy', severity: 'moderate', category: 'sexual' },
  { root: 'slut', severity: 'moderate', category: 'sexual' },
  { root: 'whore', severity: 'moderate', category: 'sexual' },
  { root: 'skank', severity: 'moderate', category: 'sexual' },
  { root: 'blowjob', severity: 'moderate', category: 'sexual' },
  { root: 'handjob', severity: 'moderate', category: 'sexual' },
  { root: 'jizz', severity: 'moderate', category: 'sexual' },
  { root: 'dildo', severity: 'moderate', category: 'sexual' },
  {
    root: 'tits',
    variants: ['titty', 'titties'],
    severity: 'moderate',
    category: 'sexual',
    note: 'No `tit` Root: it is also a bird.',
  },
  { root: 'boobs', variants: ['boobies'], severity: 'mild', category: 'sexual' },
  { root: 'horny', severity: 'mild', category: 'sexual' },
  { root: 'wank', severity: 'moderate', category: 'sexual' },
  {
    root: 'wtf',
    severity: 'mild',
    category: 'sexual',
    note: 'What the fuck; mild, as it is common in casual chat.',
  },
] satisfies Entry[];
