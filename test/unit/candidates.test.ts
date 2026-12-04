import { describe, expect, it } from 'vitest';
import { surfaceCandidates } from '../../src/core/candidates';
import { createFilter } from '../../src/core/index';
import { segment, type Word } from '../../src/core/segment';
import type { Transformation } from '../../src/core/types';
import { testBanglish, testEn } from '../support/test-lexicon';

/** Surface Candidates of the first Word of `input`, as [text, transformations]. */
function candidates(input: string): [string, readonly Transformation[]][] {
  const [word] = segment(input);
  return surfaceCandidates(word as Word).map((c) => [c.text, c.transformations]);
}

describe('surfaceCandidates', () => {
  it('lists each spelling once, with its Transformations', () => {
    expect(candidates('sh!t')).toEqual([
      ['sh!t', []],
      ['shit', ['leet']],
      ['sht', ['strip-symbols']],
    ]);
  });

  it('collapses a Bengali run of 3 or more identical Clusters to 2 and to 1, as stretch', () => {
    expect(candidates('বাললল')).toEqual([
      ['বাললল', []],
      ['বালল', ['stretch']],
      ['বাল', ['stretch']],
    ]);
  });

  it('collapses repeated Bengali marks without counting a Transformation', () => {
    expect(candidates('বাাল')).toEqual([['বাল', []]]);
  });

  it('leaves a Bengali run of 2 identical Clusters alone', () => {
    expect(candidates('বালল')).toEqual([['বালল', []]]);
  });

  it('counts the lookalike folding of the Word', () => {
    expect(candidates('fuсk')).toEqual([['fuck', ['lookalike']]]);
  });

  it('stops at 8 Candidates, fewest Transformations first, on a Word with every kind', () => {
    expect(candidates('5h1iii*t')).toEqual([
      ['5h1iii*t', []],
      ['shiiii*t', ['leet']],
      ['shliii*t', ['leet']],
      ['5h1iiit', ['strip-symbols']],
      ['5h1iii?t', ['wildcard']],
      ['5h1ii*t', ['stretch']],
      ['5h1i*t', ['stretch']],
      ['shiiiit', ['leet', 'strip-symbols']],
    ]);
  });
});

const roots = (text: string, filter = createFilter({ languages: [testEn] })) =>
  filter.find(text).map((match) => [match.text, match.root]);

describe('Latin surface Candidates in find', () => {
  it('collapses a stretched letter to one letter', () => {
    expect(roots('oh fuuuuck')).toEqual([['fuuuuck', 'fuck']]);
  });

  it('collapses a stretched letter to two letters', () => {
    expect(roots('asssss')).toEqual([['asssss', 'ass']]);
  });

  it('reads leet digits as letters', () => {
    expect(roots('sh1t 5h17')).toEqual([
      ['sh1t', 'shit'],
      ['5h17', 'shit'],
    ]);
  });

  it('reads the leet digit 1 both as i and as l', () => {
    const filter = createFilter({
      languages: [testEn],
      extraWords: { en: [{ root: 'hell', severity: 'mild', category: 'religious' }] },
    });
    expect(roots('sh1t he11', filter)).toEqual([
      ['sh1t', 'shit'],
      ['he11', 'hell'],
    ]);
  });

  it('never reads a number as leet', () => {
    const filter = createFilter({
      languages: [testEn],
      extraWords: {
        en: ['ioo', 'loo', '2o2a'].map((root) => ({
          root,
          severity: 'mild' as const,
          category: 'insult' as const,
        })),
      },
    });
    expect(roots('100 2024', filter)).toEqual([]);
  });

  it('reads ! inside a Word as leet, so the intact Word wins over its sub-Words', () => {
    const filter = createFilter({
      languages: [testEn],
      extraWords: {
        en: [
          { root: 'idiot', severity: 'mild', category: 'insult' },
          { root: 'diot', severity: 'mild', category: 'insult' },
          { root: 'sh', severity: 'mild', category: 'insult' },
        ],
      },
    });
    expect(roots('sh!t !diot', filter)).toEqual([
      ['sh!t', 'shit'],
      ['!diot', 'idiot'],
    ]);
  });

  it('strips Wildcards and leet symbols inside a Word', () => {
    const filter = createFilter({ languages: [testEn, testBanglish] });
    expect(roots('b_a_l', filter)).toEqual([['b_a_l', 'bal']]);
  });

  it('reads each Wildcard as one hidden letter', () => {
    expect(roots('f*ck f**k sh_t')).toEqual([
      ['f*ck', 'fuck'],
      ['f**k', 'fuck'],
      ['sh_t', 'shit'],
    ]);
  });

  it('needs at least 2 real letters around Wildcards', () => {
    expect(roots('**** ____ f*** ***k')).toEqual([]);
  });

  it('reads no Wildcards in a Word with two Wildcard runs', () => {
    expect(roots('f*c* *u*k')).toEqual([]);
  });

  it('keeps edge runs of ! | @ when stripping, so only the edge sub-Word matches', () => {
    const filter = createFilter({ languages: [testEn] });
    expect(filter.find('fuck! @fuck|')).toMatchObject([
      { start: 0, end: 4, text: 'fuck', root: 'fuck' },
      { start: 7, end: 11, text: 'fuck', root: 'fuck' },
    ]);
  });
});
