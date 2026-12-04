import type {
  CleanOptions,
  Filter,
  FilterOptions,
  FindOptions,
  LangId,
  LanguageModule,
  Match,
} from './types';

const LANG_IDS: readonly LangId[] = ['en', 'banglish', 'bn'];

function isLangId(value: unknown): value is LangId {
  return typeof value === 'string' && (LANG_IDS as readonly string[]).includes(value);
}

/**
 * Builds an immutable Filter from Language modules.
 *
 * Modules are read structurally, never with `instanceof`, so an ESM module can be
 * mixed with a CJS engine (spec §8).
 */
export function createFilter(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): Filter {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('createFilter: options must be an object');
  }
  validateLanguages(options.languages);

  const find = (text: string, _options?: FindOptions): Match[] => {
    assertString(text, 'find');
    return [];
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

function validateLanguages(languages: unknown): asserts languages is readonly LanguageModule[] {
  if (!Array.isArray(languages)) {
    throw new TypeError('createFilter: `languages` must be an array of Language modules');
  }
  for (const item of languages) {
    const id: unknown = typeof item === 'object' && item !== null ? item.id : undefined;
    if (!isLangId(id)) {
      throw new TypeError(
        `createFilter: expected a Language module, got ${describe(item)}. ` +
          "Import one from 'thamen-bhai/en', 'thamen-bhai/bn' or 'thamen-bhai/banglish'.",
      );
    }
  }
}

function assertString(text: unknown, method: string): asserts text is string {
  if (typeof text !== 'string') {
    throw new TypeError(`${method}: expected a string, got ${describe(text)}`);
  }
}

function describe(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'string') return JSON.stringify(value);
  return typeof value;
}
