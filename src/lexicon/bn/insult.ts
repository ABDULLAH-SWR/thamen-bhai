// Lexicon: bn/insult
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
import type { Entry } from '../../core/types';

export default [
  {
    root: 'শালা',
    severity: 'mild',
    category: 'insult',
    note: 'Literally brother-in-law; as an insult it is mild.',
  },
  { root: 'হারামজাদা', variants: ['হারামজাদি'], severity: 'severe', category: 'insult' },
  { root: 'হারামি', severity: 'moderate', category: 'insult' },
  { root: 'হারামখোর', severity: 'moderate', category: 'insult' },
  { root: 'বোকাচোদা', variants: ['বোকাচোদ', 'বোকচোদ'], severity: 'severe', category: 'insult' },
  {
    root: 'মাদারচোদ',
    severity: 'severe',
    category: 'insult',
    embedded: true,
    note: 'Embedded: catches compounds such as মাদারচোদগুলা.',
  },
  {
    root: 'বাইনচোদ',
    variants: ['বেনচোদ', 'বানচোদ', 'বাঞ্চোদ', 'বাইঞ্চোদ', 'ভেনচোদ', 'বোনচোদ'],
    severity: 'severe',
    category: 'insult',
  },
  { root: 'ধনচোদ', severity: 'severe', category: 'insult' },
  { root: 'পাগলাচোদা', severity: 'severe', category: 'insult' },
  { root: 'চোদানির পোলা', severity: 'severe', category: 'insult' },
  {
    root: 'খানকির পোলা',
    variants: ['খানকির ছেলে'],
    severity: 'severe',
    category: 'insult',
  },
  { root: 'চুদির ভাই', severity: 'severe', category: 'insult' },
  { root: 'তোর মায়েরে চুদি', variants: ['তোর মারে চুদি'], severity: 'severe', category: 'insult' },
  {
    root: 'গুষ্টি মারি',
    variants: ['গুষ্টির মারি', 'গুষ্টি কিলাই', 'চৌদ্দ গুষ্টি মারি', 'চৌদ্দ গুষ্টি চুদি'],
    severity: 'severe',
    category: 'insult',
    note: 'Anchored on গুষ্টি (clan); Bangla Folding makes গুস্টি the same key. মারি alone stays clean: মশা মারি (ADR-0005).',
  },
  { root: 'কুত্তার বাচ্চা', severity: 'moderate', category: 'insult' },
  {
    root: 'শুয়োরের বাচ্চা',
    variants: ['শুওরের বাচ্চা', 'শুয়রের বাচ্চা'],
    severity: 'moderate',
    category: 'insult',
  },
  { root: 'বেজন্মা', severity: 'severe', category: 'insult' },
  {
    root: 'জারজ',
    severity: 'moderate',
    category: 'insult',
    note: 'Also a formal word for a child born outside marriage.',
  },
  { root: 'গান্ডু', severity: 'moderate', category: 'insult' },
  {
    root: 'গান্ডুমারা',
    severity: 'severe',
    category: 'insult',
    note: 'Bangla Folding makes গাণ্ডুমারা the same key.',
  },
  { root: 'মাগিবাজ', severity: 'moderate', category: 'insult', note: 'মাগীবাজ folds to it.' },
  { root: 'লুচ্চা', variants: ['লুইচ্চা'], severity: 'moderate', category: 'insult' },
  { root: 'বালছাল', severity: 'moderate', category: 'insult' },
  {
    root: 'কুত্তা',
    variants: ['কুত্তি'],
    severity: 'mild',
    category: 'insult',
    note: 'Dog, used as an insult; the everyday word for dog is কুকুর.',
  },
  { root: 'আবাল', severity: 'mild', category: 'insult' },
  { root: 'ভোদাই', severity: 'mild', category: 'insult', note: 'Fool.' },
  {
    root: 'খচ্চর',
    severity: 'mild',
    category: 'insult',
    note: 'Mule, used as an insult; the animal itself is rarely written about.',
  },
  {
    root: 'টোকাই',
    severity: 'mild',
    category: 'insult',
    note: 'Street child, used as a classist insult.',
  },
  {
    root: 'ফকিন্নি',
    severity: 'mild',
    category: 'insult',
    note: 'Beggar woman, used as a classist insult.',
  },
] satisfies Entry[];
