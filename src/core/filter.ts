import { surfaceCandidates } from './candidates';
import { buildIndexes, describe } from './index-build';
import { lookupKey } from './lookup';
import { resolveOverlaps } from './resolve';
import { segment } from './segment';
import type {
  CleanOptions,
  Filter,
  FilterOptions,
  FindOptions,
  LanguageModule,
  Match,
} from './types';

/** Builds an immutable Filter from Language modules (spec §2.3, §2.4). */
export function createFilter(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): Filter {
  const indexes = buildIndexes(options);

  const find = (text: string, _options?: FindOptions): Match[] => {
    assertString(text, 'find');
    const matches: Match[] = [];
    for (const word of segment(text)) {
      const candidates = surfaceCandidates(word);
      for (const index of indexes) {
        if (index.script !== word.script) continue;
        const entry = candidates
          .map((candidate) => lookupKey(index, candidate.text))
          .find((hit) => hit !== undefined);
        if (entry === undefined) continue;
        matches.push({
          start: word.start,
          end: word.end,
          text: text.slice(word.start, word.end),
          root: entry.root,
          lang: index.lang,
          severity: entry.severity,
          category: entry.category,
        });
      }
    }
    return resolveOverlaps(matches, text.length);
  };

  return Object.freeze({
    check(text: string): boolean {
      assertString(text, 'check');
      return find(text).length > 0;
    },
    find,
    clean(text: string, _options?: CleanOptions): string {
      assertString(text, 'clean');
      return text;
    },
  });
}

function assertString(text: unknown, method: string): asserts text is string {
  if (typeof text !== 'string') {
    throw new TypeError(`${method}: expected a string, got ${describe(text)}`);
  }
}
