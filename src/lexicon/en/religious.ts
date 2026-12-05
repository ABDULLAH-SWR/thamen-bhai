// Lexicon: en/religious
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'damn',
    variants: ['damned', 'dammit', 'damnit'],
    severity: 'mild',
    category: 'religious',
    suffixes: false,
    note: 'No suffixes, so "damning evidence" stays clean.',
  },
  {
    root: 'goddamn',
    variants: ['goddam', 'godamn', 'goddammit', 'goddamnit'],
    severity: 'moderate',
    category: 'religious',
  },
  { root: 'jesus fucking christ', severity: 'moderate', category: 'religious' },
  {
    root: 'christ killer',
    severity: 'severe',
    category: 'religious',
    note: 'Antisemitic slur.',
  },
] satisfies Entry[];
