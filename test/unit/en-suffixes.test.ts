import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import type { Entry } from '../../src/core/types';
import { testEn } from '../support/test-lexicon';

const roots = (text: string, extra: readonly Entry[] = []) =>
  createFilter({ languages: [testEn], extraWords: { en: extra } })
    .find(text)
    .map((match) => [match.text, match.root]);

describe('English suffix stripping', () => {
  it('strips -ing', () => {
    expect(roots('fucking hell')).toEqual([['fucking', 'fuck']]);
  });

  it('strips -ed, -ers and -es', () => {
    expect(roots('fucked fuckers bitches pissed')).toEqual([
      ['fucked', 'fuck'],
      ['fuckers', 'fuck'],
      ['bitches', 'bitch'],
      ['pissed', 'piss'],
    ]);
  });

  it('strips -ies and restores the y', () => {
    expect(roots('pussies')).toEqual([['pussies', 'pussy']]);
  });

  it('never strips down to a stem shorter than 3 letters', () => {
    const ho: Entry = { root: 'ho', severity: 'moderate', category: 'insult' };
    const as: Entry = { root: 'as', severity: 'mild', category: 'insult' };
    expect(roots('ho hoes hos hoing ases', [ho, as])).toEqual([['ho', 'ho']]);
  });

  it('matches an Entry with suffixes: false only uninflected', () => {
    const damn: Entry = { root: 'damn', severity: 'mild', category: 'religious', suffixes: false };
    expect(roots('damned damns damn', [damn])).toEqual([['damn', 'damn']]);
  });

  it('strips at most 2 stacked suffixes', () => {
    expect(roots('fuckingers fuckingerses')).toEqual([['fuckingers', 'fuck']]);
  });

  it('undoubles a final consonant left by a suffix', () => {
    expect(roots('shitty fucker shitting')).toEqual([
      ['shitty', 'shit'],
      ['fucker', 'fuck'],
      ['shitting', 'shit'],
    ]);
  });
});
