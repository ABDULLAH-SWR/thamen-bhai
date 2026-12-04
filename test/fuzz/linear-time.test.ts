import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createFilter } from '../../src/core/index';
import { randomText } from '../support/random-text';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

declare const performance: { now(): number };

const filter = createFilter({ languages: [testEn, testBn, testBanglish] });

/** `unit` repeated until the text is exactly `length` UTF-16 units long. */
const fill = (unit: string, length: number): string =>
  unit.repeat(Math.ceil(length / unit.length)).slice(0, length);

/** Inputs shaped to stress each bounded step of the pipeline (ADR-0004). */
const SHAPES: [name: string, text: (length: number) => string][] = [
  [
    'random mixed text',
    (length) => fill(fc.sample(randomText(), { numRuns: 200, seed: 7 }).join(' '), length),
  ],
  ['spaced Latin letters (cross-Word joining)', (length) => fill('b a l e r q ', length)],
  ['spaced Bengali Clusters (cross-Word joining)', (length) => fill('মা গি বা ', length)],
  ['dotted letters in one Chunk (in-Chunk joining)', (length) => fill('b.a.l.', length)],
  ['one long Latin Word', (length) => fill('fuckshitdamn', length)],
  ['split sub-Words at ! | @', (length) => fill('sh!t|a@', length)],
  ['leet digits and Wildcards', (length) => fill('5h17f*ck1', length)],
  ['a stretched letter', (length) => `f${fill('u', length - 3)}ck`],
  ['one base letter with many marks', (length) => `e${fill('\u0301\u0327', length - 1)}`],
  ['one long Bengali conjunct', (length) => fill('ক্', length)],
  ['invisible characters between letters', (length) => fill('f\u200bu\u00adc\u2060k ', length)],
  [
    'a long group, then many invisible characters',
    (length) => `e${fill('\u0301', length / 2 - 1)}${fill('\u200b', length / 2)}`,
  ],
  ['repeated Phrase prefixes', (length) => fill('son of a ', length)],
];

/** Fastest of `runs` timings of find(text), in microseconds per character. */
function timePerCharacter(text: string, runs: number): number {
  let fastest = Number.POSITIVE_INFINITY;
  for (let run = 0; run < runs; run++) {
    const started = performance.now();
    filter.find(text);
    fastest = Math.min(fastest, performance.now() - started);
  }
  return (fastest * 1000) / text.length;
}

describe('linear time (spec §7, ADR-0004)', () => {
  it.each(SHAPES)(
    'keeps time per character bounded from 1k to 100k: %s',
    (_, text) => {
      const small = text(1_000);
      const large = text(100_000);
      expect(small).toHaveLength(1_000);
      expect(large).toHaveLength(100_000);
      timePerCharacter(small, 5); // warm up
      const smallCost = timePerCharacter(small, 10);
      const largeCost = timePerCharacter(large, 2);
      // Linear work keeps the cost about equal; quadratic work would grow it about 100x.
      expect(largeCost / smallCost).toBeLessThan(10);
    },
    120_000,
  );
});
