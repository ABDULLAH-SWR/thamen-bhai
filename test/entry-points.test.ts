import { describe, expect, it } from 'vitest';
import * as ai from '../src/ai/index';
import * as core from '../src/core/index';
import type { LanguageModule } from '../src/core/types';
import * as main from '../src/index';
import { banglish } from '../src/languages/banglish';
import { bn } from '../src/languages/bn';
import { en } from '../src/languages/en';
import { hinglish } from '../src/languages/hinglish';
import { testBanglish, testBn, testEn } from './support/test-lexicon';

describe('entry points', () => {
  it('exports createFilter from the main entry', () => {
    expect(main.createFilter).toBeTypeOf('function');
  });

  it('exports the hybrid Filter and Judges from the ai entry', () => {
    const exported = {
      createHybridFilter: ai.createHybridFilter,
      customJudge: ai.customJudge,
      gemini: ai.gemini,
      groq: ai.groq,
      openAICompatible: ai.openAICompatible,
      openai: ai.openai,
      openrouter: ai.openrouter,
      JudgeError: ai.JudgeError,
      isJudgeError: ai.isJudgeError,
    };
    for (const [name, value] of Object.entries(exported)) {
      expect(value, name).toBeTypeOf('function');
    }
  });

  it('exports createFilter from the core entry', () => {
    expect(core.createFilter).toBeTypeOf('function');
  });

  it('exports a Language module from each Language entry', () => {
    expect(en.id).toBe('en');
    expect(bn.id).toBe('bn');
    expect(banglish.id).toBe('banglish');
    expect(hinglish.id).toBe('hinglish');
  });
});

describe('main entry with string languages', () => {
  const words = {
    en: [{ root: 'zonk', severity: 'mild', category: 'insult' }],
    bn: [{ root: 'ঝংকা', severity: 'mild', category: 'insult' }],
    banglish: [{ root: 'jhonka', severity: 'mild', category: 'insult' }],
    hinglish: [{ root: 'ghonta', severity: 'mild', category: 'insult' }],
  } as const;

  it('turns on only the named Languages', () => {
    const filter = main.createFilter({ languages: ['bn'], extraWords: { bn: words.bn } });
    expect(filter.find('zonk ঝংকা jhonka ghonta').map((match) => [match.text, match.lang])).toEqual([
      ['ঝংকা', 'bn'],
    ]);
  });

  it('turns on all four Languages by default', () => {
    const filter = main.createFilter({ extraWords: words });
    expect(filter.find('zonk ঝংকা jhonka ghonta').map((match) => match.lang)).toEqual([
      'en',
      'bn',
      'banglish',
      'hinglish',
    ]);
  });

  it('rejects extraWords for a Language that is switched off', () => {
    expect(() =>
      main.createFilter({ languages: ['en', 'bn'], extraWords: { banglish: words.banglish } }),
    ).toThrow(TypeError);
  });
});

describe('core entry with Language modules', () => {
  const banglishInput = 'tui ekta khanki, magir baccha';

  it('ignores Banglish input when built from [en, bn]', () => {
    const filter = core.createFilter({ languages: [testEn, testBn] });
    expect(filter.find(banglishInput)).toEqual([]);
    expect(filter.check(banglishInput)).toBe(false);
  });

  it('reads modules structurally, so a copy from another ESM or CJS build still works', () => {
    // A dual-package install can load a module object the engine did not create (spec §8).
    const copy = JSON.parse(JSON.stringify(testEn)) as LanguageModule;
    const filter = core.createFilter({ languages: [copy] });
    expect(filter.find('what the fuck').map((match) => match.root)).toEqual(['fuck']);
  });

  it('catches the same input once the banglish module is added', () => {
    const filter = core.createFilter({ languages: [testEn, testBn, testBanglish] });
    expect(filter.find(banglishInput).map((match) => [match.text, match.lang])).toEqual([
      ['khanki', 'banglish'],
      ['magir', 'banglish'],
    ]);
  });
});
