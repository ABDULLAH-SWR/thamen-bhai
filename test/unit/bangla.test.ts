import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

const roots = (text: string, extra?: readonly Entry[]) =>
  createFilter({
    languages: [testBn],
    extraWords: extra === undefined ? undefined : { bn: extra },
  })
    .find(text)
    .map((match) => [match.text, match.root]);

describe('Bangla Folding', () => {
  it('folds ী to ি', () => {
    expect(roots('মাগী')).toEqual([['মাগী', 'মাগি']]);
  });

  it('folds ূ to ু', () => {
    expect(roots('শূয়োর')).toEqual([['শূয়োর', 'শুয়োর']]);
  });

  it('folds শ and ষ to স', () => {
    expect(roots('বেশ্যা বেষ্যা বেস্যা')).toEqual([
      ['বেশ্যা', 'বেশ্যা'],
      ['বেষ্যা', 'বেশ্যা'],
      ['বেস্যা', 'বেশ্যা'],
    ]);
  });

  it('folds ণ to ন', () => {
    expect(roots('খাণকি')).toEqual([['খাণকি', 'খানকি']]);
  });

  it('folds a bare য to জ', () => {
    expect(roots('হারামযাদা')).toEqual([['হারামযাদা', 'হারামজাদা']]);
  });

  it('keeps the nukta of য়, so it never folds into জ', () => {
    const precomposed = 'শুয়োর';
    const decomposed = 'শুয়োর';
    const jaWithNukta = 'শুজ়োর';
    expect(roots(`${precomposed} ${decomposed} ${jaWithNukta}`)).toEqual([
      [precomposed, 'শুয়োর'],
      [decomposed, 'শুয়োর'],
    ]);
  });

  it('ignores ঁ', () => {
    expect(roots('ভোঁদা')).toEqual([['ভোঁদা', 'ভোদা']]);
  });

  it('treats ৎ and ত্ as the same spelling', () => {
    const extra: Entry[] = [{ root: 'কুৎসিত', severity: 'mild', category: 'insult' }];
    const spelledOut = 'কুত্সিত';
    expect(roots(spelledOut, extra)).toEqual([[spelledOut, 'কুৎসিত']]);
  });

  it('ignores ZWJ and ZWNJ inside a Word', () => {
    expect(roots('বা‍ল বা‌ল')).toEqual([
      ['বা‍ল', 'বাল'],
      ['বা‌ল', 'বাল'],
    ]);
  });
});

describe('Bangla Exclusions', () => {
  it('applies an Exclusion written in another Bangla spelling', () => {
    const filter = createFilter({ languages: [testBn], exclude: ['মাগী'] });
    expect(filter.find('মাগি বাল').map((match) => match.root)).toEqual(['বাল']);
  });
});

describe('Bangla suffix stripping', () => {
  it('strips -র after a vowel sign', () => {
    expect(roots('মাগির')).toEqual([['মাগির', 'মাগি']]);
  });

  it('does not strip -র after a consonant', () => {
    expect(roots('বালর')).toEqual([]);
  });

  it('strips -গুলো', () => {
    expect(roots('মাগিগুলো')).toEqual([['মাগিগুলো', 'মাগি']]);
  });

  it('strips -গুলোর', () => {
    expect(roots('মাগিগুলোর')).toEqual([['মাগিগুলোর', 'মাগি']]);
  });

  it('strips -ের, which puts a vowel sign on a consonant-final stem', () => {
    expect(roots('বালের')).toEqual([['বালের', 'বাল']]);
  });

  it('strips -দের', () => {
    expect(roots('মাগিদের')).toEqual([['মাগিদের', 'মাগি']]);
  });

  it('strips -রা', () => {
    expect(roots('মাগিরা')).toEqual([['মাগিরা', 'মাগি']]);
  });

  it.each([
    ['-য়ের', 'মাগিয়ের', 'মাগি'],
    ['-টা', 'বালটা', 'বাল'],
    ['-টি', 'বালটি', 'বাল'],
    ['-কে', 'মাগিকে', 'মাগি'],
    ['-রে', 'মাগিরে', 'মাগি'],
  ])('strips %s', (_suffix, word, root) => {
    expect(roots(word)).toEqual([[word, root]]);
  });

  it('counts -গুলোর as one suffix, so it stacks with one more', () => {
    expect(roots('বালটাগুলোর')).toEqual([['বালটাগুলোর', 'বাল']]);
  });

  it('strips at most 2 stacked suffixes', () => {
    expect(roots('মাগিদেরকেরা')).toEqual([]);
  });

  it('keeps at least 2 Clusters after stripping', () => {
    expect(roots('গু গুকে গুরা')).toEqual([['গু', 'গু']]);
  });
});

describe('Bangla stretch', () => {
  it('collapses a repeated vowel sign to one', () => {
    expect(roots('মাগিিি')).toEqual([['মাগিিি', 'মাগি']]);
  });

  it('collapses a run of 3 or more identical Clusters to one', () => {
    expect(roots('মাগিগিগি বালললল')).toEqual([
      ['মাগিগিগি', 'মাগি'],
      ['বালললল', 'বাল'],
    ]);
  });
});

describe('Bangla-script English', () => {
  it('matches ফাক and শিট as bn when every Language is on', () => {
    const filter = createFilter({ languages: [testEn, testBanglish, testBn] });
    expect(filter.find('ফাক শিট')).toMatchObject([
      { text: 'ফাক', root: 'ফাক', lang: 'bn' },
      { text: 'শিট', root: 'শিট', lang: 'bn' },
    ]);
  });

  it('still catches ফাক and শিট with en disabled', () => {
    expect(roots('ফাক শিট')).toEqual([
      ['ফাক', 'ফাক'],
      ['শিট', 'শিট'],
    ]);
  });
});
