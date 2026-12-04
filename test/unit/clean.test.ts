import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

const extra = (root: string): Entry => ({ root, severity: 'severe', category: 'sexual' });

const all = createFilter({
  languages: [testEn, testBanglish, testBn],
  extraWords: { banglish: [extra('khankir pola')], bn: [extra('চোদ')] },
});

describe('clean', () => {
  it('masks each letter of a Match and keeps its Separators', () => {
    expect(all.clean('b.a.l.e.r')).toBe('*.*.*.*.*');
  });

  it.each([
    ['khankir pola', '******* ****'],
    ['f*ck', '****'],
    ['f🍆ck', '****'],
    ['sh!t', '****'],
    ['fuck!', '****!'],
    ['চোদ', '**'],
    ['b|a|l', '*****'],
  ])('masks %s as %s', (text, masked) => {
    expect(all.clean(text)).toBe(masked);
  });

  it('leaves casing and punctuation outside Matches unchanged', () => {
    expect(all.clean('Oh FUCK, you (Shala)! মাগি.')).toBe('Oh ****, you (*****)! **.');
  });

  it('returns text without Matches unchanged', () => {
    expect(all.clean('Global Herbal, Scunthorpe!')).toBe('Global Herbal, Scunthorpe!');
  });

  it('keeps the first masked Cluster of each Match with keepFirst', () => {
    expect(all.clean('fuck you, .b.a.l', { keepFirst: true })).toBe('f*** you, .b.*.*');
  });

  it('keeps a whole Bengali Cluster with keepFirst, vowel sign included', () => {
    expect(all.clean('মাগি খানকি', { keepFirst: true })).toBe('মা* খা**');
  });

  it('writes a custom mask for each masked Cluster', () => {
    expect(all.clean('f.u.c.k মাগি', { mask: '#' })).toBe('#.#.#.# ##');
    expect(all.clean('shit', { mask: '[x]' })).toBe('[x][x][x][x]');
  });

  it('replaces each whole Match with the replacer, ignoring mask and keepFirst', () => {
    const cleaned = all.clean('Oh b.a.l, khankir pola!', {
      mask: '#',
      keepFirst: true,
      replacer: (match) => `<${match.root}:${match.lang}:${match.text.length}>`,
    });
    expect(cleaned).toBe('Oh <bal:banglish:5>, <khankir pola:banglish:12>!');
  });

  it('is not idempotent where a bn Match touches a Latin Word (the §7 exception)', () => {
    // The mask joins the Latin Word as a Wildcard, which the next clean() reads as a letter.
    expect(all.clean('shগুt')).toBe('sh*t');
    expect(all.clean('sh*t')).toBe('****');
    expect(all.clean('sh গু t')).toBe('sh * t');
    expect(all.clean('sh * t')).toBe('sh * t');
  });
});
