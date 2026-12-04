// Benchmarks for spec §7. Informational only: CI never fails on them.
// Content warning: the sample text contains offensive language by design.
import { bench, describe } from 'vitest';
import { createFilter as createCoreFilter } from '../src/core/index';
import { createFilter } from '../src/index';
import { testBanglish, testBn, testEn } from '../test/support/test-lexicon';

/** Code-switched bn/en/banglish text, with Matches and evasions, cut to 1,000 characters. */
const SAMPLE = [
  'ami ajke office e jacchi, traffic ta onek kharap. ',
  'তুমি কেমন আছো? আজকে আবহাওয়া খুব সুন্দর। ',
  'This meeting could have been an email, honestly. ',
  'oi shala, tor kotha shune matha gorom hoye gelo! ',
  'what the f*ck is this, sh1t code again. ',
  'মাগির মতো কথা বলিস না, হারামজাদা। ',
  'b.a.l.e.r kaj korish na, khanki magigula. ',
  'Global herbal balcony in Scunthorpe, a classic cocktail. ',
  'Dhaka, Chittagong, Khulna, Barishal, Sylhet. ',
  'fuuuuck that, bhai, cholo cha khai. ',
]
  .join('')
  .repeat(5)
  .slice(0, 1_000);

const shipped = createFilter();
const synthetic = createCoreFilter({ languages: [testEn, testBn, testBanglish] });

describe('find on 1,000 characters of mixed bn/en/banglish (target: p50 < 1 ms)', () => {
  bench('default Filter (shipped Lexicons)', () => {
    shipped.find(SAMPLE);
  });

  bench('test Lexicon Filter', () => {
    synthetic.find(SAMPLE);
  });
});

describe('createFilter with all three Languages (target: < 20 ms)', () => {
  bench('main entry, shipped Lexicons', () => {
    createFilter();
  });

  bench('core entry, test Lexicons', () => {
    createCoreFilter({ languages: [testEn, testBn, testBanglish] });
  });
});
