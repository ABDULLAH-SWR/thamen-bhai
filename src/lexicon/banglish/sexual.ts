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
    variants: ['chuda'],
    severity: 'severe',
    category: 'sexual',
    note: 'Folds to `coda`; the English word coda is on allow.ts.',
  },
  {
    root: 'chudi',
    variants: ['chudsi', 'chudbo', 'chudmu', 'chudum', 'chudlam'],
    severity: 'severe',
    category: 'sexual',
    note: 'Also catches chudir (chudi + -r). Bangla চুড়ি (bangle) is usually written churi.',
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
  { root: 'chutmarani', severity: 'severe', category: 'sexual' },
  { root: 'gudmarani', severity: 'severe', category: 'sexual' },
  { root: 'rendi', severity: 'severe', category: 'sexual' },
] satisfies Entry[];
