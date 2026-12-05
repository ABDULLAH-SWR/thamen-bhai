// Engine support for a fourth Language, hinglish (spec §2.2, §5.3.6, §5.11.3), with the
// synthetic test Lexicon.
// Content warning: this file contains offensive language by design.
import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testBanglish, testBn, testEn, testHinglish } from '../support/test-lexicon';

const entry = (root: string): Entry => ({ root, severity: 'moderate', category: 'insult' });
const found = (filter: ReturnType<typeof createFilter>, text: string) =>
  filter.find(text).map((match) => [match.text, match.root, match.lang]);

describe('hinglish Language', () => {
  it('accepts a hinglish module on the core entry and routes Latin Words to it', () => {
    const filter = createFilter({ languages: [testHinglish] });
    expect(found(filter, 'tu kamina hai, lund')).toEqual([
      ['kamina', 'kamina', 'hinglish'],
      ['lund', 'lund', 'hinglish'],
    ]);
  });

  it('never routes Bengali Words to it', () => {
    const filter = createFilter({
      languages: [testHinglish],
      extraWords: { hinglish: [entry('বাল')] },
    });
    expect(filter.find('বাল')).toEqual([]);
  });

  it('applies its own Allowlist', () => {
    const filter = createFilter({
      languages: [testHinglish],
      extraWords: { hinglish: [entry('lunds')] },
    });
    expect(filter.find('lunds')).toEqual([]);
  });

  it('takes extraWords and rejects them when hinglish is not enabled', () => {
    const on = createFilter({
      languages: [testHinglish],
      extraWords: { hinglish: [entry('ullu')] },
    });
    expect(found(on, 'ullu')).toEqual([['ullu', 'ullu', 'hinglish']]);
    expect(() =>
      createFilter({ languages: [testEn], extraWords: { hinglish: [entry('ullu')] } }),
    ).toThrow(TypeError);
  });

  it('ranks en, then banglish, then hinglish when everything else ties', () => {
    const filter = createFilter({
      languages: [testHinglish, testBanglish, testEn, testBn],
      extraWords: {
        hinglish: [entry('zonk'), entry('jhonk')],
        banglish: [entry('jhonk')],
        en: [entry('zonk')],
      },
    });
    expect(found(filter, 'zonk jhonk')).toEqual([
      ['zonk', 'zonk', 'en'],
      ['jhonk', 'jhonk', 'banglish'],
    ]);
  });

  it('keeps the winner when only hinglish matches', () => {
    const filter = createFilter({ languages: [testEn, testBanglish, testHinglish] });
    expect(found(filter, 'tatti khabar')).toEqual([['tatti', 'tatti', 'hinglish']]);
  });
});
