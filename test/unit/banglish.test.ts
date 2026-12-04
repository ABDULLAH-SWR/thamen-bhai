import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry, LanguageModule } from '../../src/core/types';
import { testBanglish, testEn } from '../support/test-lexicon';

const roots = (
  text: string,
  options: { languages?: readonly LanguageModule[]; extra?: readonly Entry[] } = {},
) =>
  createFilter({
    languages: options.languages ?? [testBanglish],
    extraWords: options.extra === undefined ? undefined : { banglish: options.extra },
  })
    .find(text)
    .map((match) => [match.text, match.root]);

describe('Banglish suffix stripping', () => {
  it('strips -r after a vowel', () => {
    expect(roots('magir')).toEqual([['magir', 'magi']]);
  });

  it('does not strip -r after a consonant', () => {
    expect(roots('balr')).toEqual([]);
  });

  it('strips -gula, -der and -er, and stacks two suffixes', () => {
    expect(roots('magigula magigular shalader chodar baler')).toEqual([
      ['magigula', 'magi'],
      ['magigular', 'magi'],
      ['shalader', 'shala'],
      ['chodar', 'choda'],
      ['baler', 'bal'],
    ]);
  });

  it('matches baler through its own Entry when one exists', () => {
    const extra: Entry[] = [{ root: 'baler', severity: 'severe', category: 'insult' }];
    expect(
      createFilter({ languages: [testBanglish], extraWords: { banglish: extra } }).find('baler'),
    ).toMatchObject([{ text: 'baler', root: 'baler', severity: 'severe' }]);
  });

  it('collapses a stretched vowel before folding and stripping', () => {
    expect(roots('baaaaler')).toEqual([['baaaaler', 'bal']]);
  });
});

describe('Banglish and English together', () => {
  it('applies an Exclusion written in another Banglish spelling', () => {
    const filter = createFilter({ languages: [testBanglish], exclude: ['SAALA'] });
    expect(filter.find('shala sala bal').map((match) => match.root)).toEqual(['bal']);
  });

  it('never folds English: with only en enabled, folded spellings do not match', () => {
    const enOnly = createFilter({ languages: [testEn] });
    expect(enOnly.find('phuck sit bichh')).toEqual([]);
  });

  it('resolves an en and a banglish Match on the same span to en', () => {
    const fuck: Entry = { root: 'fuck', severity: 'severe', category: 'sexual' };
    const filter = createFilter({
      languages: [testBanglish, testEn],
      extraWords: { banglish: [fuck] },
    });
    expect(filter.find('fuck phuck')).toMatchObject([
      { text: 'fuck', lang: 'en' },
      { text: 'phuck', lang: 'banglish' },
    ]);
  });
});

describe('Banglish Phonetic Folding', () => {
  it('folds sh to s', () => {
    expect(roots('shala sala')).toEqual([
      ['shala', 'shala'],
      ['sala', 'shala'],
    ]);
  });

  it('folds kh to k', () => {
    expect(roots('khanki kanki')).toEqual([
      ['khanki', 'khanki'],
      ['kanki', 'khanki'],
    ]);
  });

  it('folds bh to v', () => {
    expect(roots('bhoda voda')).toEqual([
      ['bhoda', 'bhoda'],
      ['voda', 'bhoda'],
    ]);
  });

  it('folds a word-final y to i, but no other y', () => {
    expect(roots('magy magi maygi')).toEqual([
      ['magy', 'magi'],
      ['magi', 'magi'],
    ]);
  });

  it('folds aa to a', () => {
    expect(roots('baal saala')).toEqual([
      ['baal', 'bal'],
      ['saala', 'shala'],
    ]);
  });

  it.each([
    ['ee', 'i', 'neeta', 'nita'],
    ['oo', 'u', 'poonda', 'punda'],
    ['ph', 'f', 'phata', 'fata'],
    ['z', 'j', 'zata', 'jata'],
    ['q', 'k', 'qata', 'kata'],
    ['w', 'u', 'wata', 'uata'],
  ])('folds %s to %s', (_from, _to, root, input) => {
    const extra: Entry[] = [{ root, severity: 'mild', category: 'insult' }];
    expect(roots(`${root} ${input}`, { extra })).toEqual([
      [root, root],
      [input, root],
    ]);
  });

  it('folds ch to c', () => {
    expect(roots('coda')).toEqual([['coda', 'choda']]);
  });

  it('folds a doubled consonant to one', () => {
    expect(roots('chodda choda')).toEqual([
      ['chodda', 'choda'],
      ['choda', 'choda'],
    ]);
  });
});
