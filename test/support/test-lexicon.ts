// Synthetic Lexicon for engine tests. Engine tests must never use the shipped Lexicons.
// Content warning: this file contains offensive language by design.
import { defineLanguage } from '../../src/core/language';
import type { Entry } from '../../src/core/types';
import { phoneticFold } from '../../src/rules/banglish/fold';
import { banglishStackedSuffixLength, banglishStems } from '../../src/rules/banglish/suffixes';
import { banglaFold } from '../../src/rules/bn/fold';
import { bnStackedSuffixLength, bnStems } from '../../src/rules/bn/suffixes';
import { enStackedSuffixLength, enStems } from '../../src/rules/en/suffixes';
import { hinglishFold } from '../../src/rules/hinglish/fold';
import { hinglishStackedSuffixLength, hinglishStems } from '../../src/rules/hinglish/suffixes';

export const testEnEntries: readonly Entry[] = [
  { root: 'fuck', variants: ['fuk', 'fck'], severity: 'severe', category: 'sexual' },
  { root: 'shit', variants: ['shyt'], severity: 'moderate', category: 'bodily' },
  { root: 'damn', severity: 'mild', category: 'religious' },
  { root: 'ass', severity: 'moderate', category: 'bodily' },
  { root: 'bitch', severity: 'severe', category: 'insult' },
  { root: 'pussy', severity: 'severe', category: 'sexual' },
  { root: 'piss', severity: 'mild', category: 'bodily' },
  { root: 'cunt', severity: 'severe', category: 'sexual', embedded: true },
];

/** Words that really collide with an Embedded test Entry. */
export const testEnAllow: readonly string[] = ['scunthorpe'];

export const testEn = defineLanguage('en', {
  entries: testEnEntries,
  allow: testEnAllow,
  stems: enStems,
  stackedSuffixLength: enStackedSuffixLength,
});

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
  stackedSuffixLength: banglishStackedSuffixLength,
});

export const testBnEntries: readonly Entry[] = [
  { root: 'মাগি', severity: 'severe', category: 'sexual' },
  { root: 'বাল', severity: 'moderate', category: 'bodily' },
  { root: 'খানকি', severity: 'severe', category: 'sexual' },
  { root: 'শুয়োর', severity: 'moderate', category: 'insult' },
  { root: 'হারামজাদা', severity: 'severe', category: 'insult' },
  { root: 'বেশ্যা', severity: 'severe', category: 'sexual' },
  { root: 'ভোদা', severity: 'severe', category: 'sexual' },
  { root: 'গু', severity: 'mild', category: 'bodily' },
  // Bangla-script English: a word belongs to the Language whose rules catch it (ADR-0002).
  { root: 'ফাক', severity: 'severe', category: 'sexual' },
  { root: 'শিট', severity: 'moderate', category: 'bodily' },
];

export const testBn = defineLanguage('bn', {
  entries: testBnEntries,
  fold: banglaFold,
  stems: bnStems,
  stackedSuffixLength: bnStackedSuffixLength,
});

export const testHinglishEntries: readonly Entry[] = [
  { root: 'lund', severity: 'severe', category: 'sexual' },
  { root: 'kamina', severity: 'moderate', category: 'insult' },
  { root: 'tatti', severity: 'mild', category: 'bodily' },
];

/** Words that really collide with a test hinglish Entry. */
export const testHinglishAllow: readonly string[] = ['lunds'];

export const testHinglish = defineLanguage('hinglish', {
  entries: testHinglishEntries,
  allow: testHinglishAllow,
  fold: hinglishFold,
  stems: hinglishStems,
  stackedSuffixLength: hinglishStackedSuffixLength,
});
