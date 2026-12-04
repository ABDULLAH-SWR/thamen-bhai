import { createFilter as createCoreFilter } from './core/filter';
import type { Filter, FilterOptions, LangId, LanguageModule } from './core/types';
import { banglish } from './languages/banglish';
import { bn } from './languages/bn';
import { en } from './languages/en';

export type {
  Category,
  CleanOptions,
  Entry,
  Filter,
  FilterOptions,
  FindOptions,
  LangId,
  LanguageModule,
  Match,
  MatchExplanation,
  Severity,
  Transformation,
} from './core/types';

const ALL_LANGUAGES: readonly LangId[] = ['en', 'bn', 'banglish'];

/**
 * Builds an immutable Filter. All three Languages are on by default.
 *
 * Turning a Language off here only switches it off at runtime; it does not shrink
 * the bundle. Use `thamen-bhai/core` with Language modules for that (ADR-0003).
 */
export function createFilter(
  options: FilterOptions & { languages?: readonly LangId[] } = {},
): Filter {
  const { languages = ALL_LANGUAGES, ...rest } = options;
  if (!Array.isArray(languages)) {
    throw new TypeError('createFilter: `languages` must be an array of LangIds');
  }
  return createCoreFilter({ ...rest, languages: languages.map(toModule) });
}

function toModule(id: LangId): LanguageModule {
  switch (id) {
    case 'en':
      return en;
    case 'bn':
      return bn;
    case 'banglish':
      return banglish;
    default:
      throw new TypeError(`createFilter: unknown LangId ${JSON.stringify(id)}`);
  }
}
