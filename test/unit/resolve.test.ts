import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry, Severity } from '../../src/core/types';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

const entry = (root: string, severity: Severity = 'moderate'): Entry => ({
  root,
  severity,
  category: 'insult',
});

const winners = (filter: ReturnType<typeof createFilter>, text: string) =>
  filter.find(text).map((match) => [match.text, match.root, match.lang]);

describe('Overlap resolution', () => {
  it('prefers the higher Severity on spans of equal length', () => {
    // `bal` is moderate in banglish; a mild en `bal` would win only on Language.
    const filter = createFilter({
      languages: [testEn, testBanglish],
      extraWords: { en: [entry('bal', 'mild')] },
    });
    expect(winners(filter, 'bal')).toEqual([['bal', 'bal', 'banglish']]);
  });

  it('prefers fewer Transformations on spans of equal length and Severity', () => {
    // en reaches `bals` by stripping -s; banglish has `bals` itself.
    const filter = createFilter({
      languages: [testEn, testBanglish],
      extraWords: { en: [entry('bal')], banglish: [entry('bals')] },
    });
    expect(winners(filter, 'bals')).toEqual([['bals', 'bals', 'banglish']]);
  });

  it('ranks the Candidates of one Word like any other candidate Matches', () => {
    // `sh!t` reads as `shit` (moderate, leet) before `sht` (severe, strip-symbols).
    const filter = createFilter({
      languages: [testEn],
      extraWords: { en: [entry('sht', 'severe')] },
    });
    expect(winners(filter, 'sh!t')).toEqual([['sh!t', 'sht', 'en']]);
  });

  it('prefers the longer span over a higher Severity', () => {
    const filter = createFilter({
      languages: [testEn],
      extraWords: { en: [entry('what the fuck', 'mild')] },
    });
    expect(winners(filter, 'what the fuck')).toEqual([['what the fuck', 'what the fuck', 'en']]);
  });

  it('prefers en over banglish when length, Severity and Transformations tie', () => {
    const filter = createFilter({
      languages: [testBanglish, testEn],
      extraWords: { en: [entry('bal')] },
    });
    expect(winners(filter, 'bal')).toEqual([['bal', 'bal', 'en']]);
  });

  it('prefers the earlier start when everything else ties', () => {
    const filter = createFilter({
      languages: [testEn],
      extraWords: { en: [entry('foo bar'), entry('bar baz')] },
    });
    expect(winners(filter, 'foo bar baz')).toEqual([['foo bar', 'foo bar', 'en']]);
  });

  it('gives the same output for any order of Languages and on every run', () => {
    const text = 'bal, b.a.l.e.r! khankir মাগির shiiit বালললল fuuuck';
    const forward = createFilter({ languages: [testEn, testBanglish, testBn] });
    const backward = createFilter({ languages: [testBn, testBanglish, testEn] });
    const expected = forward.find(text);
    expect(expected.length).toBeGreaterThan(0);
    expect(forward.find(text)).toEqual(expected);
    expect(backward.find(text)).toEqual(expected);
  });
});

describe('explain', () => {
  const all = createFilter({
    languages: [testEn, testBanglish, testBn],
    extraWords: {
      en: [{ root: 'cock', severity: 'severe', category: 'sexual', embedded: true }],
      banglish: [entry('khankir pola', 'severe')],
    },
  });
  const explained = (text: string) =>
    all.find(text, { explain: true }).map((match) => [match.root, match.explain]);

  it('is absent by default', () => {
    const [match] = all.find('fuck');
    expect(match).toBeDefined();
    expect(match).not.toHaveProperty('explain');
  });

  it('gives the winning Candidate and its Transformations', () => {
    expect(explained('fuuuuck')).toEqual([
      ['fuck', { candidate: 'fuck', transformations: ['stretch'] }],
    ]);
  });

  it.each([
    ['shalader', 'shala', 'salader', ['phonetic-fold', 'suffix']],
    ['মাগীর', 'মাগি', 'মাগির', ['bangla-fold', 'suffix']],
    ['fuckers', 'fuck', 'fuckers', ['suffix']],
    ['cocktails', 'cock', 'cocktails', ['embedded']],
    ['b.a.l.e.r', 'bal', 'baler', ['strip-symbols', 'suffix']],
    ['f u c k', 'fuck', 'fuck', ['join-separated']],
    ['KHANKIR polara', 'khankir pola', 'kankir polara', ['phonetic-fold', 'suffix']],
  ])('explains %s', (text, root, candidate, transformations) => {
    expect(explained(text)).toEqual([[root, { candidate, transformations }]]);
  });
});
