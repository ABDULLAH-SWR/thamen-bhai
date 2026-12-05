// Lexicon: hinglish/sexual
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Keys are Hinglish Phonetically Folded (spec §5.7a), so `lawda`/`lavda` or `chinal`/`cinal`
// are one key: list a Variant only when it folds to a different key.
import type { Entry } from '../../core/types';

export default [
  {
    root: 'lund',
    variants: ['lauda', 'loda', 'lavda', 'laude', 'lodu'],
    severity: 'severe',
    category: 'sexual',
    note: 'Collides with the Swedish city Lund, and laude with "summa cum laude": both accepted, like magi. Whole word only, so blunder and Lundgren stay clean. lawda folds to lavda; loda + -e makes English lode, which is on allow.ts.',
  },
  {
    root: 'chut',
    severity: 'severe',
    category: 'sexual',
    suffixes: false,
    note: 'Folds to `cut`: the English word is on allow.ts. No suffixes, so chute and cuter stay clean.',
  },
  {
    root: 'chinal',
    severity: 'severe',
    category: 'sexual',
    note: 'Whole word only, so china, chinar and Chinese stay clean.',
  },
  {
    root: 'randi',
    severity: 'severe',
    category: 'sexual',
    note: 'Collides with the given name Randi; accepted, as in banglish. English randy folds to it: randy is on allow.ts.',
  },
  { root: 'bhosda', variants: ['bhosdi'], severity: 'severe', category: 'sexual' },
] satisfies Entry[];
