// Lexicon: banglish/bodily
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'bal',
    severity: 'moderate',
    category: 'bodily',
    note: 'Whole word plus suffixes (baler, balgula); balti is on allow.ts.',
  },
  {
    root: 'gu',
    severity: 'mild',
    category: 'bodily',
    note: 'Two letters, so never suffix-stripped down to.',
  },
  {
    root: 'hoga',
    severity: 'moderate',
    category: 'bodily',
    note: 'Collides with Hindi hoga ("will be") in Romanized Hindi.',
  },
  { root: 'heda', severity: 'moderate', category: 'bodily' },
  { root: 'putki', severity: 'moderate', category: 'bodily' },
  { root: 'haga', severity: 'mild', category: 'bodily' },
] satisfies Entry[];
