import { createFilter as createCoreFilter } from './core/filter';
import type {
  CleanOptions,
  Filter,
  FilterOptions,
  FindOptions,
  LangId,
  LanguageModule,
  Match,
} from './core/types';
import { banglish } from './languages/banglish';
import { bn } from './languages/bn';
import { en } from './languages/en';
import { hinglish } from './languages/hinglish';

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

const ALL_LANGUAGES: readonly LangId[] = ['en', 'bn', 'banglish', 'hinglish'];

/**
 * Builds an immutable Filter. All four Languages are on by default.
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

let defaultFilter: Filter | undefined;

/**
 * The default Filter (spec §6), built on first use and then cached, so importing the
 * package stays cheap on cold starts (spec §2.3).
 */
function getDefaultFilter(): Filter {
  defaultFilter ??= createFilter();
  return defaultFilter;
}

/** `true` if the default Filter finds at least one Match in `text`. */
export function check(text: string): boolean {
  return getDefaultFilter().check(text);
}

/** Non-overlapping Matches of the default Filter, sorted by `start`. */
export function find(text: string, options?: FindOptions): Match[] {
  return getDefaultFilter().find(text, options);
}

/** `text` with every Match of the default Filter masked. */
export function clean(text: string, options?: CleanOptions): string {
  return getDefaultFilter().clean(text, options);
}

function toModule(id: LangId): LanguageModule {
  switch (id) {
    case 'en':
      return en;
    case 'bn':
      return bn;
    case 'banglish':
      return banglish;
    case 'hinglish':
      return hinglish;
    default:
      throw new TypeError(`createFilter: unknown LangId ${JSON.stringify(id)}`);
  }
}
