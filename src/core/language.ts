import type { StemVisitor } from './suffix';
import type { Entry, LangId, LanguageModule } from './types';

/** A Language's matching rules. Each module carries its own, so dropping it drops them. */
export interface LanguageRules {
  /** Folding applied to index keys and Candidates: Phonetic or Bangla Folding. */
  readonly fold?: (text: string) => string;
  /**
   * Visits the suffix-stripped stems of a Candidate, fewest stripped suffixes first, until
   * `visit` returns `true`; returns whether it did.
   */
  readonly stems?: (text: string, visit: StemVisitor) => boolean;
  /** The largest total length of stacked suffixes that `stems` can strip. */
  readonly stackedSuffixLength?: number;
}

/**
 * The internal shape of a Language module. The engine reads it structurally, never with
 * `instanceof`, so ESM and CJS copies of a module mix safely (spec §8).
 */
export interface LanguageData extends LanguageModule, LanguageRules {
  readonly entries: readonly Entry[];
  /** Allowlist: words that really collide with an Entry (spec §4.2). */
  readonly allow?: readonly string[];
}

/** Assembles a Language module from its Lexicon and rules. */
export function defineLanguage(
  id: LangId,
  data: LanguageRules & { entries: readonly Entry[]; allow?: readonly string[] },
): LanguageData {
  return Object.freeze({ ...data, id });
}

/** Reads a module's Lexicon; modules without one contribute no Entries. */
export function entriesOf(module: LanguageModule): readonly Entry[] {
  return (module as Partial<LanguageData>).entries ?? [];
}

/** Reads a module's Allowlist; modules without one allow nothing. */
export function allowOf(module: LanguageModule): readonly string[] {
  const { allow } = module as Partial<LanguageData>;
  return Array.isArray(allow) ? allow : [];
}

/** Reads a module's rules; a module without rules matches only unchanged Candidates. */
export function rulesOf(module: LanguageModule): LanguageRules {
  const { fold, stems, stackedSuffixLength } = module as Partial<LanguageData>;
  return {
    fold: typeof fold === 'function' ? fold : undefined,
    stems: typeof stems === 'function' ? stems : undefined,
    stackedSuffixLength: typeof stackedSuffixLength === 'number' ? stackedSuffixLength : undefined,
  };
}
