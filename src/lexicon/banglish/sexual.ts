// Lexicon: banglish/sexual
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Keys are Phonetically Folded (spec §5.7), so `chuda`/`cuda` or `bhoda`/`voda` are one key:
// list a Variant only when it folds to a different key.
import type { Entry } from '../../core/types';

export default [
  {
    root: 'choda',
    variants: ['chuda', 'chodas', 'chodna', 'chodu', 'chodse', 'chodbo', 'chodbi'],
    severity: 'severe',
    category: 'sexual',
    note: 'Folds to `coda`, and chodas to `codas`: the English words are on allow.ts.',
  },
  {
    root: 'chudi',
    variants: [
      'chudsi',
      'chudbo',
      'chudmu',
      'chudum',
      'chudlam',
      'chud',
      'chudbi',
      'chudse',
      'chude',
    ],
    severity: 'severe',
    category: 'sexual',
    note: 'Also catches chudir (chudi + -r). Bangla চুড়ি (bangle) is usually written churi. chud folds to `cud`, which is on allow.ts.',
  },
  { root: 'chodachudi', severity: 'severe', category: 'sexual' },
  {
    root: 'khanki',
    severity: 'severe',
    category: 'sexual',
    embedded: true,
    note: 'Embedded: catches khankimagi and khankirpola written as one word.',
  },
  {
    root: 'magi',
    severity: 'severe',
    category: 'sexual',
    note: 'Collides with English Magi (the wise men); accepted.',
  },
  {
    root: 'beshya',
    variants: ['bessha', 'beissa'],
    severity: 'severe',
    category: 'sexual',
  },
  { root: 'bhoda', severity: 'severe', category: 'sexual' },
  {
    root: 'chutmarani',
    variants: ['chudmarani', 'chodmarani', 'chut marani'],
    severity: 'severe',
    category: 'sexual',
  },
  {
    root: 'chut',
    severity: 'severe',
    category: 'sexual',
    suffixes: false,
    note: 'Folds to `cut`: the English word is on allow.ts. No suffixes, so cuter and cutter stay clean, and chuti (holiday) never matches.',
  },
  {
    root: 'guder',
    severity: 'severe',
    category: 'sexual',
    note: 'The bare gud is left out: it also means good.',
  },
  {
    root: 'leora',
    variants: ['lewra', 'laora', 'lawra', 'lavda'],
    severity: 'severe',
    category: 'sexual',
    note: 'lawra and lewra fold to `laura` and `leura`: the names Laura and Leura are on allow.ts.',
  },
  { root: 'putkimara', severity: 'severe', category: 'sexual' },
  { root: 'hogamarani', severity: 'severe', category: 'sexual' },
  { root: 'chudurbudur', severity: 'mild', category: 'sexual' },
  { root: 'gudmarani', severity: 'severe', category: 'sexual' },
  {
    root: 'rendi',
    variants: ['randi'],
    severity: 'severe',
    category: 'sexual',
    note: 'randi collides with the given name Randi; accepted.',
  },
] satisfies Entry[];
