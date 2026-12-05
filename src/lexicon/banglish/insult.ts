// Lexicon: banglish/insult
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'shala',
    severity: 'mild',
    category: 'insult',
    note: 'Literally brother-in-law; as an insult it is mild.',
  },
  {
    root: 'haramzada',
    variants: ['haramzade', 'haramzadi'],
    severity: 'severe',
    category: 'insult',
  },
  { root: 'harami', severity: 'moderate', category: 'insult' },
  { root: 'haramkhor', severity: 'moderate', category: 'insult' },
  {
    root: 'bokachoda',
    variants: ['bokachuda', 'bokachod'],
    severity: 'severe',
    category: 'insult',
  },
  {
    root: 'madarchod',
    variants: ['madarchud', 'maderchod', 'motherchod'],
    severity: 'severe',
    category: 'insult',
    embedded: true,
    note: 'Embedded: catches compounds such as madarchodgula.',
  },
  {
    root: 'bainchod',
    variants: ['behenchod', 'benchod', 'bhenchod'],
    severity: 'severe',
    category: 'insult',
  },
  {
    root: 'khankir pola',
    variants: ['khankir chele', 'khankir pula'],
    severity: 'severe',
    category: 'insult',
  },
  {
    root: 'chudir bhai',
    variants: ['chudirbhai'],
    severity: 'severe',
    category: 'insult',
  },
  {
    root: 'tor mare chudi',
    variants: ['tor mayre chudi', 'tor maa re chudi'],
    severity: 'severe',
    category: 'insult',
  },
  { root: 'kuttar baccha', severity: 'moderate', category: 'insult' },
  {
    root: 'shuorer baccha',
    variants: ['shuyorer baccha'],
    severity: 'moderate',
    category: 'insult',
  },
  { root: 'gandu', severity: 'moderate', category: 'insult' },
  {
    root: 'kutta',
    variants: ['kutti'],
    severity: 'mild',
    category: 'insult',
    note: 'Dog, used as an insult; the everyday word for dog is kukur. kutti folds to kuti: kuti and kutir are on allow.ts.',
  },
  { root: 'abal', severity: 'mild', category: 'insult' },
  {
    root: 'tokai',
    severity: 'mild',
    category: 'insult',
    note: 'Street child, used as a classist insult.',
  },
  {
    root: 'lengra',
    severity: 'moderate',
    category: 'insult',
    note: 'Mocks a limp. The mango variety is spelled langra and stays clean.',
  },
] satisfies Entry[];
