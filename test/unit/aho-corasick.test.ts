import { describe, expect, it } from 'vitest';
import { createAutomaton } from '../../src/core/aho-corasick';

const search = (keys: readonly string[], text: string) =>
  createAutomaton(keys.map((key) => [key, key] as const)).search(text);

describe('createAutomaton', () => {
  it('finds a key inside a longer text', () => {
    expect(search(['fuck'], 'xfuckface')).toBe('fuck');
  });

  it('finds nothing when no key occurs', () => {
    expect(search(['fuck', 'cunt'], 'country fun')).toBeUndefined();
    expect(search([], 'anything')).toBeUndefined();
  });

  it('reports the hit that ends first, preferring the longest key among those', () => {
    expect(search(['he', 'she', 'his', 'hers'], 'ushers')).toBe('she');
  });

  it('follows failure links after a partial match', () => {
    expect(search(['abcd', 'bcx'], 'abcx')).toBe('bcx');
  });

  it('reports a key that ends inside a longer partial match', () => {
    expect(search(['abcde', 'cd'], 'abcdz')).toBe('cd');
  });
});
