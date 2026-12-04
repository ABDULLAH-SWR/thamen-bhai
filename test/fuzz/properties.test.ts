import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { createFilter } from '../../src/core/index';
import { randomText } from '../support/random-text';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

const filter = createFilter({ languages: [testEn, testBn, testBanglish] });

/** Enough runs to reach rare combinations while keeping the suite quick. */
const RUNS = { numRuns: 2_000 };

// Thousands of runs per property outlast Vitest's default 5 s timeout on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

describe('random text', () => {
  it('contains Matches often enough for the properties to mean something', () => {
    const samples = fc.sample(randomText(), { numRuns: 1_000, seed: 1 });
    const matching = samples.filter((text) => filter.find(text).length > 1);
    expect(matching.length).toBeGreaterThan(200);
  });
});

describe('find on random text (spec §7)', () => {
  it('never throws and returns Matches that slice the original text', () => {
    fc.assert(
      fc.property(randomText(), (text) => {
        for (const match of filter.find(text)) {
          expect(match.start).toBeGreaterThanOrEqual(0);
          expect(match.start).toBeLessThan(match.end);
          expect(match.end).toBeLessThanOrEqual(text.length);
          expect(text.slice(match.start, match.end)).toBe(match.text);
        }
      }),
      RUNS,
    );
  });

  it('returns Matches sorted by start that do not overlap', () => {
    fc.assert(
      fc.property(randomText(), (text) => {
        const matches = filter.find(text);
        for (let i = 1; i < matches.length; i++) {
          const previous = matches[i - 1] as (typeof matches)[number];
          const current = matches[i] as (typeof matches)[number];
          expect(current.start).toBeGreaterThanOrEqual(previous.end);
        }
      }),
      RUNS,
    );
  });

  it('agrees with check', () => {
    fc.assert(
      fc.property(randomText(), (text) => {
        expect(filter.check(text)).toBe(filter.find(text).length > 0);
      }),
      RUNS,
    );
  });
});

/**
 * The §7 exception to idempotence: a `bn` Match that touches non-Bengali text with no
 * whitespace or Separator between, so its mask joins a Latin Word as Wildcards.
 */
function bnMatchTouchesLatinWord(text: string): boolean {
  const apart = /[\s\p{Script=Bengali}]|(?![@!|*#_])\p{P}/u;
  const touches = (index: number) => {
    const point = text.codePointAt(index);
    return point !== undefined && !apart.test(String.fromCodePoint(point));
  };
  return filter
    .find(text)
    .some((match) => match.lang === 'bn' && (touches(match.start - 1) || touches(match.end)));
}

describe('clean on random text (spec §7)', () => {
  it('is idempotent with the default mask, outside the §7 exception', () => {
    fc.assert(
      fc.property(randomText(), (text) => {
        fc.pre(!bnMatchTouchesLatinWord(text));
        const cleaned = filter.clean(text);
        expect(filter.clean(cleaned)).toBe(cleaned);
      }),
      RUNS,
    );
  });

  it('returns the text unchanged when find returns no Match', () => {
    fc.assert(
      fc.property(randomText(), (text) => {
        if (filter.find(text).length === 0) expect(filter.clean(text)).toBe(text);
      }),
      RUNS,
    );
  });
});
