// Lexicon: en/bodily
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'shit',
    variants: ['shite', 'shyt'],
    severity: 'moderate',
    category: 'bodily',
    note: 'Not Embedded: shitake contains it.',
  },
  { root: 'bullshit', severity: 'moderate', category: 'bodily' },
  { root: 'horseshit', severity: 'moderate', category: 'bodily' },
  {
    root: 'ass',
    variants: ['asses'],
    severity: 'moderate',
    category: 'bodily',
    suffixes: false,
    note: 'No suffixes: stacked stripping reads assess, assessed and assessing as ass.',
  },
  { root: 'arse', severity: 'mild', category: 'bodily' },
  { root: 'piss', severity: 'mild', category: 'bodily' },
  { root: 'crap', severity: 'mild', category: 'bodily' },
  { root: 'turd', severity: 'mild', category: 'bodily' },
] satisfies Entry[];
