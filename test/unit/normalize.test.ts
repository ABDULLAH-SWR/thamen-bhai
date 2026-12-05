import { describe, expect, it } from 'vitest';
import { normalize } from '../../src/core/normalize';

/** The original-text span covered by norm units [from, to). */
function originalOf(input: string, from: number, to: number): string {
  const { origStart, origEnd } = normalize(input);
  return input.slice(origStart[from], origEnd[to - 1]);
}

describe('normalize', () => {
  it('folds fullwidth letters to ASCII and maps each back to its fullwidth original', () => {
    const input = 'ｆｕｃｋ';
    const result = normalize(input);
    expect(result.norm).toBe('fuck');
    expect([0, 1, 2, 3].map((i) => originalOf(input, i, i + 1))).toEqual(['ｆ', 'ｕ', 'ｃ', 'ｋ']);
  });

  it('expands the ﬁ ligature to fi, with both units mapping to the one ligature', () => {
    const result = normalize('aﬁb');
    expect(result.norm).toBe('afib');
    expect(originalOf('aﬁb', 1, 2)).toBe('ﬁ');
    expect(originalOf('aﬁb', 2, 3)).toBe('ﬁ');
  });

  it('composes the vowel signs ে + া into ো inside one Cluster', () => {
    const input = '\u099A\u09C7\u09BEদ';
    const result = normalize(input);
    expect(result.norm).toBe('চোদ');
    expect(originalOf(input, 0, 2)).toBe('\u099A\u09C7\u09BE');
  });

  it('strips diacritics from Latin letters and maps each letter back with its marks', () => {
    expect(normalize('bökächödä').norm).toBe('bokachoda');
    const zalgo = 'f̸u̸c̸k̸';
    expect(normalize(zalgo).norm).toBe('fuck');
    expect(originalOf(zalgo, 0, 1)).toBe('f̸');
  });

  it('strips a Latin letter run of more than 30 marks whole, so normalization stays linear', () => {
    const input = `f${'̸'.repeat(100)}uck`;
    const result = normalize(input);
    expect(result.norm).toBe('fuck');
    expect(originalOf(input, 0, 1)).toBe(`f${'̸'.repeat(100)}`);
  });

  it('keeps Bengali vowel signs, hasanta and nukta', () => {
    expect(normalize('খানকি চোদ্দ বাঁড়া').norm).toBe('খানকি চোদ্দ বাঁড়া');
  });

  it('gives a Bengali vowel sign after a separator its own offset', () => {
    const input = 'খ.া';
    expect(normalize(input).norm).toBe('খ.া');
    expect(originalOf(input, 1, 2)).toBe('.');
    expect(originalOf(input, 2, 3)).toBe('া');
  });

  it('gives precomposed and decomposed ড় the same normalized form', () => {
    expect(normalize('বা\u09DCি').norm).toBe(normalize('বা\u09A1\u09BCি').norm);
  });

  it('removes zero-width characters while the span still covers them', () => {
    const input = 'f\u200Bu\u00ADc\u2060k\u034F\uFEFF';
    expect(normalize(input).norm).toBe('fuck');
    expect(originalOf(input, 0, 4)).toBe(input);
    expect(originalOf(input, 2, 3)).toBe('c\u2060');
  });

  it('removes bidi controls, including a leading one, while the span still covers them', () => {
    const input = '\u202Eab\u2066c\u2069';
    expect(normalize(input).norm).toBe('abc');
    expect(originalOf(input, 0, 1)).toBe('\u202Ea');
    expect(originalOf(input, 1, 2)).toBe('b\u2066');
    expect(originalOf(input, 2, 3)).toBe('c\u2069');
  });

  it('removes a variation selector inside a word but keeps one on an emoji', () => {
    expect(normalize('f\uFE0Fuck').norm).toBe('fuck');
    expect(normalize('ok ❤\uFE0F').norm).toBe('ok ❤\uFE0F');
  });

  it('lowercases norm while the original slice keeps its casing', () => {
    const input = 'FUCK you';
    expect(normalize(input).norm).toBe('fuck you');
    expect(originalOf(input, 0, 4)).toBe('FUCK');
  });

  it('treats a surrogate pair as one code point', () => {
    const input = '\u{1D405}\u{1D414}';
    expect(normalize(input).norm).toBe('fu');
    expect(originalOf(input, 0, 1)).toBe('\u{1D405}');
    expect(originalOf(input, 1, 2)).toBe('\u{1D414}');
  });
});
