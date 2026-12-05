// Severity contract: the Severities the README promises for words that review and food
// platforms meet every day. A change here is a deliberate, documented Lexicon decision.
// Content warning: this file contains offensive language by design.
import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/index';

const moderate = createFilter({ minSeverity: 'moderate' });
const all = createFilter();

const severities = (text: string) =>
  all.find(text).map((match) => `${match.root}:${match.severity}`);

describe('Severity contract', () => {
  it.each([
    ['baler restaurant', 'bal:moderate'],
    ['বালের রেস্টুরেন্ট', 'বাল:moderate'],
    ['gusti mari', 'gusti mari:severe'],
    ['গুষ্টি মারি', 'গুষ্টি মারি:severe'],
  ])('%s is blocked at minSeverity moderate (%s)', (text, expected) => {
    expect(severities(text)).toEqual([expected]);
    expect(moderate.check(text)).toBe(true);
  });

  it.each([
    ['khabar ta gu er moto', 'gu:mild'],
    ['গুয়ের মত খাবার', 'গু:mild'],
    ['shala waiter', 'shala:mild'],
  ])('%s is mild: found by default, not at minSeverity moderate (%s)', (text, expected) => {
    expect(severities(text)).toEqual([expected]);
    expect(moderate.check(text)).toBe(false);
  });
});
