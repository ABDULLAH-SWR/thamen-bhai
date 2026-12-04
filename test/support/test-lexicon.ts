// Synthetic Lexicon for engine tests. Engine tests must never use the shipped Lexicons.
// Content warning: this file contains offensive language by design.
import { defineLanguage } from '../../src/core/language';
import type { Entry } from '../../src/core/types';
import { phoneticFold } from '../../src/rules/banglish/fold';
import { banglishStems } from '../../src/rules/banglish/suffixes';
import { enStems } from '../../src/rules/en/suffixes';

export const testEnEntries: readonly Entry[] = [
  { root: 'fuck', variants: ['fuk'], severity: 'severe', category: 'sexual' },
  { root: 'shit', variants: ['shyt'], severity: 'moderate', category: 'bodily' },
  { root: 'damn', severity: 'mild', category: 'religious' },
  { root: 'ass', severity: 'moderate', category: 'bodily' },
  { root: 'bitch', severity: 'severe', category: 'insult' },
  { root: 'pussy', severity: 'severe', category: 'sexual' },
  { root: 'piss', severity: 'mild', category: 'bodily' },
];

export const testEn = defineLanguage('en', { entries: testEnEntries, stems: enStems });

export const testBanglishEntries: readonly Entry[] = [
  { root: 'bal', severity: 'moderate', category: 'bodily' },
  { root: 'shala', severity: 'mild', category: 'insult' },
  { root: 'khanki', severity: 'severe', category: 'sexual' },
  { root: 'bhoda', severity: 'moderate', category: 'insult' },
  { root: 'magi', severity: 'severe', category: 'sexual' },
  { root: 'choda', severity: 'severe', category: 'sexual' },
];

export const testBanglish = defineLanguage('banglish', {
  entries: testBanglishEntries,
  fold: phoneticFold,
  stems: banglishStems,
});

export const testBnEntries: readonly Entry[] = [];

export const testBn = defineLanguage('bn', { entries: testBnEntries });
