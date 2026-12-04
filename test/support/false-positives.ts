import type { Filter } from '../../src/core/types';

/** The samples of a False-positive Suite file: one per line, without blanks or `#` comments. */
export function samples(file: string): string[] {
  return file
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

/** The samples in which `filter` finds a Match; a clean Suite gives none. */
export function falsePositives(filter: Filter, lines: readonly string[]): string[] {
  return lines.filter((line) => filter.find(line).length > 0);
}
