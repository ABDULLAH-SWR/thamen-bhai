export type LangId = 'bn' | 'en' | 'banglish' | 'hinglish';
export type Severity = 'mild' | 'moderate' | 'severe';
export type Category = 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily';

export interface Entry {
  /** Canonical spelling. Contains whitespace => Phrase Entry. */
  root: string;
  /** Explicit alternative spellings. */
  variants?: readonly string[];
  severity: Severity;
  category: Category;
  /** Also match inside larger words (single-word Entries only). */
  embedded?: boolean;
  /** Opt out of suffix stripping for this Entry. */
  suffixes?: false;
  /** Reviewer context; not used for matching. */
  note?: string;
}

export interface Match {
  /** UTF-16 index into the original input. */
  start: number;
  /** Exclusive; `input.slice(start, end) === text`. */
  end: number;
  text: string;
  /** The Entry's root as written in the Lexicon. */
  root: string;
  lang: LangId;
  severity: Severity;
  category: Category;
  /** Present only with `find(text, { explain: true })`. */
  explain?: MatchExplanation;
}

export type Transformation =
  | 'lookalike'
  | 'stretch'
  | 'leet'
  | 'strip-symbols'
  | 'wildcard'
  | 'join-separated'
  | 'phonetic-fold'
  | 'bangla-fold'
  | 'suffix'
  | 'embedded';

export interface MatchExplanation {
  /** The winning Candidate, folded for its Language, before suffix stripping (spec §5.11.4). */
  candidate: string;
  transformations: Transformation[];
}

export interface FilterOptions {
  /** Default `'mild'`. */
  minSeverity?: Severity;
  /** Default: all. */
  categories?: readonly Category[];
  /** Exclusions (Roots). */
  exclude?: readonly string[];
  extraWords?: Partial<Record<LangId, readonly Entry[]>>;
  extraAllow?: readonly string[];
}

export interface FindOptions {
  explain?: boolean;
}

export interface CleanOptions {
  /** Default `'*'`. */
  mask?: string;
  /** Default `false`. */
  keepFirst?: boolean;
  /** Overrides `mask` and `keepFirst`. */
  replacer?: (match: Match) => string;
}

export interface Filter {
  check(text: string): boolean;
  find(text: string, options?: FindOptions): Match[];
  clean(text: string, options?: CleanOptions): string;
}

/** A Language's rules and Lexicon. Internal fields are opaque. */
export interface LanguageModule {
  readonly id: LangId;
}
