import type { Entry, LangId, LanguageModule } from './types';

/**
 * The internal shape of a Language module. The engine reads it structurally, never with
 * `instanceof`, so ESM and CJS copies of a module mix safely (spec §8).
 */
export interface LanguageData extends LanguageModule {
  readonly entries: readonly Entry[];
}

/** Assembles a Language module from its Lexicon. */
export function defineLanguage(id: LangId, data: { entries: readonly Entry[] }): LanguageData {
  return Object.freeze({ id, entries: data.entries });
}

/** Reads a module's Lexicon; modules without one contribute no Entries. */
export function entriesOf(module: LanguageModule): readonly Entry[] {
  return (module as Partial<LanguageData>).entries ?? [];
}
