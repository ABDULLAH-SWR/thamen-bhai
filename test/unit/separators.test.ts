import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

// A global in every supported runtime; tsconfig loads no runtime types (lib es2020 only).
declare const performance: { now(): number };

const all = createFilter({ languages: [testEn, testBanglish, testBn] });

const found = (text: string) => all.find(text).map((match) => [match.text, match.root]);

describe('In-Chunk joining', () => {
  it('joins Words split by punctuation inside one Chunk', () => {
    expect(found('ba.ler')).toEqual([['ba.ler', 'bal']]);
  });

  it('joins single letters split by dots', () => {
    expect(found('b.a.l.e.r')).toEqual([['b.a.l.e.r', 'bal']]);
  });

  it('joins Words split by an emoji, which is not a Wildcard', () => {
    expect(found('f🍆ck')).toEqual([['f🍆ck', 'fuck']]);
  });
});

describe('Cross-Word joining', () => {
  it('joins single letters split by spaces', () => {
    expect(found('b a l e r')).toEqual([['b a l e r', 'bal']]);
  });

  it('joins single letters split by spaced hyphens', () => {
    expect(found('b - a - l - e - r')).toEqual([['b - a - l - e - r', 'bal']]);
  });

  it('does not join across a whitespace or punctuation run longer than 2', () => {
    expect(found('b   a   l')).toEqual([]);
    expect(found('b --- a --- l')).toEqual([]);
    expect(found('b - - a - - l')).toEqual([]);
  });

  it('leaves harmless single-letter runs alone', () => {
    expect(found('I a m here, x y z')).toEqual([]);
  });

  it('never joins only two Latin Words', () => {
    const mc: Entry = { root: 'mc', severity: 'severe', category: 'insult' };
    const filter = createFilter({ languages: [testBanglish], extraWords: { banglish: [mc] } });
    expect(filter.find('m c').map((match) => match.text)).toEqual([]);
    expect(filter.find('m c x').map((match) => match.text)).toEqual([]);
    expect(filter.find('mc').map((match) => match.text)).toEqual(['mc']);
  });

  it('joins two single-Cluster Bengali Words', () => {
    expect(found('মা গি')).toEqual([['মা গি', 'মাগি']]);
  });
});

describe('maxJoinLength', () => {
  it('leaves room for suffixes, so a Filter with only bal catches b.a.l.e.r and b a l e r', () => {
    const balOnly = createFilter({
      languages: [testBanglish],
      categories: ['bodily'],
    });
    expect(balOnly.find('b.a.l.e.r, b a l e r').map((match) => [match.text, match.root])).toEqual([
      ['b.a.l.e.r', 'bal'],
      ['b a l e r', 'bal'],
    ]);
  });
});

describe('Cross-Word joining cost', () => {
  /** `n` single letters split by spaces, in an order that spells no Root. */
  const letters = (n: number) =>
    Array.from({ length: n }, (_, i) => String.fromCharCode(97 + ((i * 7) % 26))).join(' ');

  const medianTime = (text: string): number => {
    const times = [0, 1, 2].map(() => {
      const started = performance.now();
      all.find(text);
      return performance.now() - started;
    });
    return times.sort((a, b) => a - b)[1] as number;
  };

  it('handles 10,000 space-separated single letters in linear time', () => {
    const small = medianTime(letters(1_000));
    const large = medianTime(letters(10_000));
    // Linear work grows about 10x; quadratic work would grow about 100x.
    expect(large / small).toBeLessThan(40);
  }, 30_000);
});
