// Lexicon: en/slur
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'nigger',
    severity: 'severe',
    category: 'slur',
    note: 'Not Embedded: snigger contains it.',
  },
  { root: 'nigga', severity: 'severe', category: 'slur' },
  { root: 'faggot', severity: 'severe', category: 'slur' },
  {
    root: 'paki',
    severity: 'severe',
    category: 'slur',
    note: 'Whole word only, so Pakistan and Pakistani stay clean.',
  },
  { root: 'kike', severity: 'severe', category: 'slur' },
  { root: 'gook', severity: 'severe', category: 'slur' },
  { root: 'wetback', severity: 'severe', category: 'slur' },
  { root: 'tranny', severity: 'moderate', category: 'slur' },
  {
    root: 'retard',
    severity: 'moderate',
    category: 'slur',
    note: 'Whole word plus suffixes, so retardant stays clean.',
  },
  {
    root: 'christ killer',
    severity: 'severe',
    category: 'slur',
    note: 'Antisemitic slur.',
  },
] satisfies Entry[];
