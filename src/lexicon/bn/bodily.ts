// Lexicon: bn/bodily
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'বাল',
    severity: 'moderate',
    category: 'bodily',
    note: 'Whole word plus suffixes (বালের); বালকে, বালকের and বালকেরা are on allow.ts.',
  },
  {
    root: 'গু',
    variants: ['গুয়ের', 'গুয়ে'],
    severity: 'mild',
    category: 'bodily',
    note: 'One Cluster, so never suffix-stripped down to: the inflected গুয়ের and গুয়ে are Variants.',
  },
  {
    root: 'হোগা',
    severity: 'moderate',
    category: 'bodily',
    note: 'Whole word only, so হোগলা (reed mat) stays clean.',
  },
  {
    root: 'পোঁদ',
    severity: 'moderate',
    category: 'bodily',
    note: 'Whole word only, so পোদ্দার (a surname) stays clean.',
  },
  { root: 'পুটকি', severity: 'moderate', category: 'bodily' },
  {
    root: 'গাঁড়',
    severity: 'moderate',
    category: 'bodily',
    suffixes: false,
    note: 'Folding drops ঁ, so গাড় (bury) collides: it is on allow.ts. No suffixes, so গাড়টা stays clean; গাড়ি (car) never matches.',
  },
  {
    root: 'ধোন',
    severity: 'moderate',
    category: 'bodily',
    note: 'The spelling ধন is left out: it means wealth.',
  },
  { root: 'মুত', severity: 'mild', category: 'bodily' },
  { root: 'হাগা', severity: 'mild', category: 'bodily' },
] satisfies Entry[];
