import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

/** The test Lexicon's `fuck`, made Embedded. */
const embeddedFuck: Entry = {
  root: 'fuck',
  severity: 'severe',
  category: 'sexual',
  embedded: true,
};

const all = createFilter({
  languages: [testEn, testBanglish, testBn],
  extraWords: { en: [embeddedFuck] },
});

describe('Embedded Entries', () => {
  it('match inside a larger Word, over the whole Word', () => {
    expect(all.find('you fuckface')).toMatchObject([
      { start: 4, end: 12, text: 'fuckface', root: 'fuck', lang: 'en' },
    ]);
  });

  it('match over the whole joined span', () => {
    expect(all.find('f.u.c.k.f.a.c.e')).toMatchObject([{ text: 'f.u.c.k.f.a.c.e', root: 'fuck' }]);
  });

  it('run on the folded Candidate', () => {
    const khanki: Entry = {
      root: 'khanki',
      severity: 'severe',
      category: 'sexual',
      embedded: true,
    };
    const filter = createFilter({ languages: [testBanglish], extraWords: { banglish: [khanki] } });
    expect(filter.find('kankibaz')).toMatchObject([{ text: 'kankibaz', root: 'khanki' }]);
  });

  it('do not make a non-Embedded Root match inside a larger Word', () => {
    expect(all.find('shitake assassin compassion')).toEqual([]);
  });

  it('leave an edge run of ! | @ to the edge sub-Word, outside the Match', () => {
    expect(all.find('fuck! @fuckface|')).toMatchObject([
      { start: 0, end: 4, text: 'fuck', root: 'fuck' },
      { start: 7, end: 15, text: 'fuckface', root: 'fuck' },
    ]);
  });
});

describe('Allowlist', () => {
  it('protects Scunthorpe from the Embedded cunt', () => {
    expect(all.find('Scunthorpe')).toEqual([]);
    expect(all.find('cunty')).toMatchObject([{ text: 'cunty', root: 'cunt' }]);
  });

  it('protects an allowed Word inside Wildcards and symbols, as in a hashtag', () => {
    expect(all.find('#Scunthorpe, _scunthorpe_, ***scunthorpe, scun*thorpe')).toEqual([]);
    // The hashtag sign is not a letter of the Match, so it stays outside the span.
    expect(all.find('#cunt')).toMatchObject([{ start: 1, text: 'cunt', root: 'cunt' }]);
  });

  it('adds extraAllow words, written in any casing or composition', () => {
    const cock: Entry = { root: 'cock', severity: 'severe', category: 'sexual', embedded: true };
    const filter = (extraAllow?: readonly string[]) =>
      createFilter({ languages: [testEn], extraWords: { en: [cock] }, extraAllow });
    expect(filter().find('cocktail')).toMatchObject([{ text: 'cocktail', root: 'cock' }]);
    expect(filter(['ＣＯＣＫＴａｉｌ']).find('a Cocktail, cocky')).toMatchObject([
      { text: 'cocky', root: 'cock' },
    ]);
  });

  it('does not let an allowed Word cancel a Match over several Words', () => {
    const filter = createFilter({ languages: [testBanglish], extraAllow: ['a', 'ler'] });
    expect(filter.find('b a l, ba.ler').map((match) => match.text)).toEqual(['b a l', 'ba.ler']);
  });

  it('cancels only Matches of the Language whose Allowlist holds the Word', () => {
    const cunt: Entry = { root: 'cunt', severity: 'severe', category: 'sexual', embedded: true };
    const filter = createFilter({
      languages: [testEn, testBanglish],
      extraWords: { banglish: [cunt] },
    });
    expect(filter.find('Scunthorpe')).toMatchObject([{ text: 'Scunthorpe', lang: 'banglish' }]);
  });
});
