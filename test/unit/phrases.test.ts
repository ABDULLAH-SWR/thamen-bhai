import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

const phrase = (root: string): Entry => ({ root, severity: 'severe', category: 'insult' });

const all = createFilter({
  languages: [testEn, testBanglish, testBn],
  extraWords: {
    en: [phrase('son of a bitch')],
    banglish: [phrase('khankir pola')],
    bn: [phrase('তোর মায়েরে')],
  },
});

const found = (text: string) => all.find(text).map((match) => [match.text, match.root]);

describe('Phrase Entries', () => {
  it('match a Banglish phrase over all its Words', () => {
    expect(all.find('oi khankir pola')).toMatchObject([
      { start: 3, end: 15, text: 'khankir pola', root: 'khankir pola', lang: 'banglish' },
    ]);
  });

  it('match an English phrase of 4 Words', () => {
    expect(all.find('You son of a bitch!')).toMatchObject([
      { start: 4, end: 18, text: 'son of a bitch', root: 'son of a bitch', lang: 'en' },
    ]);
  });

  it('match a Bangla phrase', () => {
    expect(all.find('তোর মায়েরে')).toMatchObject([
      { text: 'তোর মায়েরে', root: 'তোর মায়েরে', lang: 'bn' },
    ]);
  });

  it('match Words written in other spellings of the Language', () => {
    expect(found('KHANKIR POLLA')).toEqual([['KHANKIR POLLA', 'khankir pola']]);
  });

  it('tolerate punctuation between their Words', () => {
    expect(found('son-of-a-bitch khankir, pola')).toEqual([
      ['son-of-a-bitch', 'son of a bitch'],
      ['khankir, pola', 'khankir pola'],
    ]);
  });

  it('do not span a symbol or text of another script between their Words', () => {
    expect(found('khankir 🍆 pola')).toEqual([['khankir', 'khanki']]);
    expect(found('khankir টা pola')).toEqual([['khankir', 'khanki']]);
  });

  it('allow a suffix on the last Word', () => {
    expect(found('son of a bitches, khankir polara')).toEqual([
      ['son of a bitches', 'son of a bitch'],
      ['khankir polara', 'khankir pola'],
    ]);
  });

  it('do not allow a suffix on a middle Word', () => {
    expect(found('sons of a bitch')).toEqual([['bitch', 'bitch']]);
  });

  it('can be excluded by their Root in another casing and spacing', () => {
    const filter = createFilter({
      languages: [testBanglish],
      extraWords: { banglish: [phrase('khankir pola')] },
      exclude: ['Khankir   POLA'],
    });
    expect(filter.find('khankir pola').map((match) => match.root)).toEqual(['khanki']);
  });

  it('win over a single-word Match inside them', () => {
    expect(found('khankir pola')).toEqual([['khankir pola', 'khankir pola']]);
    expect(all.find('khankir')).toMatchObject([{ root: 'khanki' }]);
  });
});
