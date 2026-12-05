import { describe, expect, it } from 'vitest';
import { createFilter as createCoreFilter } from '../../src/core/index';
import { createFilter } from '../../src/index';
import banglish from '../false-positives/banglish.txt?raw';
import bn from '../false-positives/bn.txt?raw';
import en from '../false-positives/en.txt?raw';
import hinglish from '../false-positives/hinglish.txt?raw';
import { falsePositives, samples } from '../support/false-positives';
import { testEn } from '../support/test-lexicon';

const suites: [string, string][] = [
  ['en', en],
  ['bn', bn],
  ['banglish', banglish],
  ['hinglish', hinglish],
];

describe('False-positive Suite harness', () => {
  it('reads one sample per line and skips blank lines and # comments', () => {
    expect(samples('# districts\nDhaka\n\n  Bogura  \n')).toEqual(['Dhaka', 'Bogura']);
  });

  it('reports every sample in which a Filter finds a Match', () => {
    const filter = createCoreFilter({ languages: [testEn] });
    expect(falsePositives(filter, ['global', 'oh fuck', 'Scunthorpe'])).toEqual(['oh fuck']);
  });
});

describe.each(suites)('False-positive Suite: %s', (_lang, file) => {
  const lines = samples(file);
  const filter = createFilter();

  it('has samples', () => {
    expect(lines.length).toBeGreaterThan(0);
  });

  it('gives no Match with the default Filter', () => {
    expect(falsePositives(filter, lines)).toEqual([]);
  });
});
