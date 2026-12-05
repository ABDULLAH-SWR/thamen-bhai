// Lexicon: banglish/slur
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'chinku',
    severity: 'severe',
    category: 'slur',
    note: 'Slur for people with East Asian features, including Hill Tracts peoples.',
  },
  {
    root: 'malaun',
    variants: ['maloun'],
    severity: 'severe',
    category: 'slur',
    note: 'Slur against Hindus.',
  },
  {
    root: 'katua',
    severity: 'severe',
    category: 'slur',
    note: 'Slur against Muslims.',
  },
  {
    root: 'katmolla',
    variants: ['katmollah'],
    severity: 'severe',
    category: 'slur',
    note: 'Slur against devout Muslims.',
  },
] satisfies Entry[];
