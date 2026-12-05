// Lexicon: en/insult
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'motherfucker',
    variants: ['motherfucka', 'muthafucka', 'mofo'],
    severity: 'severe',
    category: 'insult',
  },
  { root: 'bitch', variants: ['btch'], severity: 'moderate', category: 'insult' },
  { root: 'stfu', severity: 'mild', category: 'insult', note: 'Shut the fuck up.' },
  { root: 'son of a bitch', severity: 'moderate', category: 'insult' },
  { root: 'bastard', severity: 'moderate', category: 'insult' },
  {
    root: 'asshole',
    variants: ['arsehole'],
    severity: 'moderate',
    category: 'insult',
  },
  { root: 'asswipe', severity: 'moderate', category: 'insult' },
  { root: 'dickhead', severity: 'moderate', category: 'insult' },
  { root: 'shithead', severity: 'moderate', category: 'insult' },
  { root: 'dipshit', severity: 'moderate', category: 'insult' },
  { root: 'dumbass', severity: 'mild', category: 'insult' },
  { root: 'jackass', severity: 'mild', category: 'insult' },
  { root: 'douchebag', severity: 'mild', category: 'insult' },
  { root: 'scumbag', severity: 'mild', category: 'insult' },
  { root: 'twat', severity: 'moderate', category: 'insult' },
  { root: 'wanker', severity: 'moderate', category: 'insult' },
  {
    root: 'prick',
    variants: ['pricks'],
    severity: 'mild',
    category: 'insult',
    suffixes: false,
    note: 'No suffixes: pricked and pricking are everyday words.',
  },
] satisfies Entry[];
