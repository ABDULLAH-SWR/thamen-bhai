// Lexicon: hinglish/insult
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'bhadwa',
    severity: 'severe',
    category: 'insult',
    note: 'Pimp. bhadva and badwa fold to it; bhadwe through -e.',
  },
  {
    root: 'madarchod',
    variants: ['maderchod'],
    severity: 'severe',
    category: 'insult',
    note: 'Also in banglish, so a core Filter with only hinglish still catches it.',
  },
  {
    root: 'behenchod',
    variants: ['bhenchod', 'behnchod', 'bhencho'],
    severity: 'severe',
    category: 'insult',
    note: 'benchod folds to bhenchod. Also in banglish.',
  },
  {
    root: 'maa ki chut',
    variants: ['teri maa ki chut'],
    severity: 'severe',
    category: 'insult',
  },
  {
    root: 'bkl',
    severity: 'severe',
    category: 'insult',
    suffixes: false,
    note: 'Abbreviation of behenchod ke laude.',
  },
  {
    root: 'mkc',
    severity: 'severe',
    category: 'insult',
    suffixes: false,
    note: 'Abbreviation of maa ki chut. The two-letter mc and bc are left out: they collide with MC, BC and "because".',
  },
  {
    root: 'tmkc',
    severity: 'severe',
    category: 'insult',
    suffixes: false,
    note: 'Abbreviation of teri maa ki chut.',
  },
  {
    root: 'bsdk',
    variants: ['bhosdike'],
    severity: 'severe',
    category: 'insult',
    suffixes: false,
    note: 'Abbreviation of bhosdi ke. Also in banglish.',
  },
  {
    root: 'kamina',
    severity: 'moderate',
    category: 'insult',
    note: 'kameena folds to it; kamine and kaminon through suffixes. kaminey is left out: it folds to kamini, a Bangla given name and flower.',
  },
  { root: 'jhatu', severity: 'moderate', category: 'insult', note: 'jhaatu folds to it.' },
  { root: 'harami', severity: 'moderate', category: 'insult', note: 'Also in banglish.' },
  { root: 'haramkhor', severity: 'moderate', category: 'insult', note: 'Also in banglish.' },
  {
    root: 'chutiya',
    severity: 'moderate',
    category: 'insult',
    note: 'chutiye and chutiyon through suffixes. Also in banglish, which also holds chutia: here chutia + -e would make English cutie (and cootie) match.',
  },
  {
    root: 'suar ki aulad',
    variants: ['suar ka bachcha'],
    severity: 'moderate',
    category: 'insult',
    note: 'Bare suar (pig) is left out: it names pork dishes in food reviews.',
  },
  { root: 'kutte ki aulad', severity: 'moderate', category: 'insult' },
  {
    root: 'bakchod',
    variants: ['bakchodi'],
    severity: 'mild',
    category: 'insult',
    note: 'Someone who talks nonsense; bakchodi is the nonsense itself.',
  },
  { root: 'ullu ka pattha', severity: 'mild', category: 'insult', note: 'Fool.' },
] satisfies Entry[];
