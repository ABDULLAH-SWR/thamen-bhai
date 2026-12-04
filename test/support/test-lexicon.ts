// Synthetic Lexicon for engine tests. Engine tests must never use the shipped Lexicons.
// Content warning: this file contains offensive language by design.
import { defineLanguage } from '../../src/core/language';
import type { Entry } from '../../src/core/types';

export const testEnEntries: readonly Entry[] = [
  { root: 'fuck', variants: ['fuk'], severity: 'severe', category: 'sexual' },
  { root: 'shit', variants: ['shyt'], severity: 'moderate', category: 'bodily' },
  { root: 'damn', severity: 'mild', category: 'religious' },
  { root: 'ass', severity: 'moderate', category: 'bodily' },
];

export const testEn = defineLanguage('en', { entries: testEnEntries });

export const testBanglishEntries: readonly Entry[] = [
  { root: 'bal', severity: 'moderate', category: 'bodily' },
];

export const testBanglish = defineLanguage('banglish', { entries: testBanglishEntries });

export const testBnEntries: readonly Entry[] = [];

export const testBn = defineLanguage('bn', { entries: testBnEntries });
