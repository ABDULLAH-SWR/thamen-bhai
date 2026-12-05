// Hinglish rules: Phonetic Folding and suffixes for Romanized Hindi (spec §5.7a).
// Content warning: this file contains offensive language by design.
import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import { hinglishFold } from '../../src/rules/hinglish/fold';
import { hinglishStackedSuffixLength, hinglishStems } from '../../src/rules/hinglish/suffixes';
import { testHinglish } from '../support/test-lexicon';

/** Every stem the Stemmer visits, with how many suffixes were stripped. */
function stems(text: string): string[] {
  const seen: string[] = [];
  hinglishStems(text, (stem, suffixes) => {
    seen.push(`${stem}/${suffixes}`);
    return false;
  });
  return seen;
}

describe('Hinglish Phonetic Folding', () => {
  it.each([
    ['aa → a', 'gaand', 'gand'],
    ['ee → i', 'kameena', 'kamina'],
    ['ii → i', 'chiiz', 'cij'],
    ['oo → u', 'loodu', 'ludu'],
    ['uu → u', 'luund', 'lund'],
    ['sh → s', 'shaitan', 'saitan'],
    ['chh → c', 'chhota', 'cota'],
    ['ch → c', 'chinal', 'cinal'],
    ['kh → k', 'haramkhor', 'haramkor'],
    ['gh → g', 'ghatiya', 'gatiya'],
    ['jh → j', 'jhatu', 'jatu'],
    ['th → t', 'pattha', 'pata'],
    ['dh → d', 'budhdhu', 'budu'],
    ['ph → f', 'phattu', 'fatu'],
    ['bh → b', 'bhadwa', 'badva'],
    ['w → v', 'badwa', 'badva'],
    ['z → j', 'zaleel', 'jalil'],
    ['q → k', 'qameena', 'kamina'],
    ['word-final y → i', 'tatty', 'tati'],
    ['doubled consonant → single', 'tatti', 'tati'],
  ])('%s: %s → %s', (_rule, input, folded) => {
    expect(hinglishFold(input)).toBe(folded);
  });

  it('merges the spellings of one word', () => {
    expect(new Set(['bhadwa', 'bhadva', 'badwa', 'bhadvaa'].map(hinglishFold))).toEqual(
      new Set(['badva']),
    );
  });

  it('keeps y inside a word and leaves unchanged text as it is', () => {
    expect(hinglishFold('chutiya')).toBe('cutiya');
    expect(hinglishFold('lund')).toBe('lund');
  });
});

describe('Hinglish suffixes', () => {
  it('turns the oblique -e and the vocative -o back into -a', () => {
    expect(stems('laude')).toContain('lauda/1');
    expect(stems('kamine')).toContain('kamina/1');
    expect(stems('kamino')).toContain('kamina/1');
  });

  it('strips the oblique plural -on, with and without the -a stem', () => {
    expect(stems('kaminon')).toContain('kamina/1');
    expect(stems('lundon')).toContain('lund/1');
  });

  it('turns -iyon back into -i', () => {
    expect(stems('randiyon')).toContain('randi/1');
  });

  it('has no feminine -i → -a rule, so kamini never reaches kamina', () => {
    expect(stems('kamini')).toEqual([]);
  });

  it('leaves at least 3 letters', () => {
    expect(stems('le')).toEqual([]);
  });

  it('reports its longest stack of suffixes', () => {
    expect(hinglishStackedSuffixLength).toBe(8);
  });

  it('matches inflected forms through a Filter', () => {
    const filter = createFilter({ languages: [testHinglish] });
    expect(filter.find('kamine log, kaminon ka').map((match) => [match.text, match.root])).toEqual([
      ['kamine', 'kamina'],
      ['kaminon', 'kamina'],
    ]);
  });
});
