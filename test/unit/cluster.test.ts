import { describe, expect, it } from 'vitest';
import { clusters } from '../../src/core/cluster';

describe('clusters', () => {
  it('keeps a Bengali consonant together with its vowel sign', () => {
    expect(clusters('চোদ')).toEqual(['চো', 'দ']);
  });

  it('joins consonants linked by hasanta into one Cluster', () => {
    expect(clusters('ক্ষমা')).toEqual(['ক্ষ', 'মা']);
  });

  it('keeps a Latin letter together with its combining accent', () => {
    expect(clusters('cafe\u0301')).toEqual(['c', 'a', 'f', 'e\u0301']);
  });

  it('keeps an emoji ZWJ sequence as one Cluster', () => {
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
    expect(clusters(`${family}!`)).toEqual([family, '!']);
  });
});
