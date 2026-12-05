// Content warning: this file contains offensive language by design.
import { describe, expect, it } from 'vitest';
import { check, clean, find } from '../../src/index';

const found = (text: string) => find(text).map((match) => [match.text, match.root]);

describe('stretched vowels in Banglish', () => {
  it('folds ii to i, so magii and magiii match magi', () => {
    expect(found('magii')).toEqual([['magii', 'magi']]);
    expect(found('magiii')).toEqual([['magiii', 'magi']]);
    expect(find('magii', { explain: true })[0]?.explain?.transformations).toEqual([
      'phonetic-fold',
    ]);
  });

  it('keeps maggi on the Allowlist', () => {
    expect(check('maggi')).toBe(false);
    expect(check('আমি maggi খাই')).toBe(false);
    expect(check('Maggi noodles khabo')).toBe(false);
  });
});

describe('symbols around a Word', () => {
  it('leaves a leading Wildcard outside the Match, so keepFirst keeps the first letter', () => {
    expect(found('#bokachoda')).toEqual([['bokachoda', 'bokachoda']]);
    expect(clean('#bokachoda', { keepFirst: true })).toBe('#b********');
    expect(clean('#bokachoda')).toBe('#*********');
  });

  it('leaves leading and trailing symbol runs outside the Match', () => {
    expect(clean('@bokachoda', { keepFirst: true })).toBe('@b********');
    expect(clean('__fuck__', { keepFirst: true })).toBe('__f***__');
    expect(clean('*fuck*')).toBe('******');
    expect(found('*fuck*')).toEqual([['fuck', 'fuck']]);
  });

  it('keeps a symbol inside the Match when it stands for a letter', () => {
    expect(found('f*ck')).toEqual([['f*ck', 'fuck']]);
    expect(found('$hit')).toEqual([['$hit', 'shit']]);
    expect(found('b.a.l.e.r')).toEqual([['b.a.l.e.r', 'bal']]);
  });
});

describe('Latin diacritics', () => {
  it('matches Latin words written with diacritics or Zalgo marks', () => {
    expect(found('bökächödä')).toEqual([['bökächödä', 'bokachoda']]);
    expect(found('f̸u̸c̸k̸')).toEqual([['f̸u̸c̸k̸', 'fuck']]);
    expect(found(`f${'̶'.repeat(50)}uck`)).toEqual([[`f${'̶'.repeat(50)}uck`, 'fuck']]);
    expect(clean('what the fück')).toBe('what the ****');
  });

  it('leaves innocent accented words clean', () => {
    expect(check('café naïve résumé Zoë São Paulo Malmö')).toBe(false);
  });
});

describe('Bengali letters split by separators', () => {
  it('joins vowel signs split off by dots, hyphens or spaces', () => {
    expect(found('খ.া.ন.কি')).toEqual([['খ.া.ন.কি', 'খানকি']]);
    expect(found('ব-ো-ক-া-চ-ো-দ-া')).toEqual([['ব-ো-ক-া-চ-ো-দ-া', 'বোকাচোদা']]);
    expect(found('খ া ন কি')).toEqual([['খ া ন কি', 'খানকি']]);
  });

  it('masks every Cluster and keeps the separators', () => {
    expect(clean('খ.া.ন.কি')).toBe('*.*.*.*');
    expect(clean('খ.া.ন.কি', { keepFirst: true })).toBe('খ.*.*.*');
    expect(clean('ব-ো-ক-া-চ-ো-দ-া')).toBe('*-*-*-*-*-*-*-*');
  });

  it('leaves ordinary Bangla with punctuation clean', () => {
    expect(check('আমি ভালো আছি। তুমি কেমন আছো?')).toBe(false);
    expect(check('খা-দা-ও, বা.ড়ি যা')).toBe(false);
  });
});
