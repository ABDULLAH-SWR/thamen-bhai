import { type Automaton, createAutomaton } from './aho-corasick';
import { clusters } from './cluster';
import { createKeyFilter, type KeyFilter } from './key-filter';
import { allowOf, entriesOf, type LanguageRules, rulesOf } from './language';
import { normalize } from './normalize';
import type { Script } from './segment';
import type {
  Category,
  Entry,
  FilterOptions,
  LangId,
  LanguageModule,
  Severity,
  Transformation,
} from './types';

/** Everything `find` needs for one enabled Language, built once in `createFilter`. */
export interface LanguageIndex extends LanguageRules {
  readonly lang: LangId;
  /** Words of this script are routed to the Language (spec §5.3.6). */
  readonly script: Script;
  /** The Transformation counted when `fold` changes a Candidate. */
  readonly foldKind: Transformation;
  /** Word index: index key → Entry, for single-word Roots and Variants (spec §4.3). */
  readonly words: ReadonlyMap<string, Entry>;
  /** Length of the longest key in `words`; a longer key cannot be in it. */
  readonly longestKey: number;
  /** Pre-check for `words`, so most misses are found without hashing the key. */
  readonly wordFilter: KeyFilter;
  /** Phrase index: the key of a Phrase Entry's first word → its Phrases (spec §4.3, §5.10). */
  readonly phrases: ReadonlyMap<string, readonly Phrase[]>;
  /** Wildcard index: Latin single-word keys of length ≥ 4, bucketed by length (spec §4.3). */
  readonly wildcards: ReadonlyMap<number, readonly (readonly [string, Entry])[]>;
  /** Allowlist set: keys normalized with NFKC and lowercasing only (spec §4.3). */
  readonly allow: ReadonlySet<string>;
  /** Pre-check for `allow`. */
  readonly allowFilter: KeyFilter;
  /** Automaton over the index keys of Embedded Roots, found inside Candidates (spec §5.9). */
  readonly embedded: Automaton<readonly [string, Entry]>;
}

/** One spelling of a Phrase Entry: the index key of each of its words. */
export interface Phrase {
  readonly words: readonly string[];
  readonly entry: Entry;
}

const LANG_IDS: readonly LangId[] = ['en', 'banglish', 'hinglish', 'bn'];
/** Severities from least to most offensive. */
export const SEVERITY_RANK: Readonly<Record<Severity, number>> = {
  mild: 0,
  moderate: 1,
  severe: 2,
};
const SEVERITIES = Object.keys(SEVERITY_RANK) as readonly Severity[];
const CATEGORIES: readonly Category[] = ['sexual', 'slur', 'insult', 'religious', 'bodily'];
const LATIN_LETTERS = /(?=\p{L})\p{Script=Latin}/gu;

/**
 * Validates Filter options and turns the enabled Lexicons into lookup tables (spec §2.5,
 * §2.6, §4.3). Modules are read structurally, never with `instanceof` (spec §8).
 */
export function buildIndexes(
  options: FilterOptions & { languages: readonly LanguageModule[] },
): LanguageIndex[] {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('createFilter: options must be an object');
  }
  validateLanguages(options.languages);
  validateExtraWordLanguages(options.extraWords, options.languages);
  const minSeverity = options.minSeverity ?? 'mild';
  assertSeverity(minSeverity, 'minSeverity');
  for (const category of options.categories ?? []) assertCategory(category, 'categories');

  // Entries outside the options are never indexed, so they never compete (spec §2.5).
  const minRank = SEVERITY_RANK[minSeverity];
  const categories = options.categories === undefined ? undefined : new Set(options.categories);

  return options.languages.map((module) => {
    const rules = rulesOf(module);
    // A Phrase's words are folded one by one, like single-word keys (spec §5.10).
    const keyOf = (spelling: string): string =>
      indexKey(spelling)
        .trim()
        .split(/\s+/u)
        .map((word) => (rules.fold === undefined ? word : rules.fold(word)))
        .join(' ');
    // Exclusions are normalized like Roots and compared with Roots only, never Variants.
    const excluded = new Set((options.exclude ?? []).map(keyOf));
    const isSelected = (entry: Entry): boolean =>
      SEVERITY_RANK[entry.severity] >= minRank &&
      (categories === undefined || categories.has(entry.category)) &&
      !excluded.has(keyOf(entry.root));
    const { words, phrases } = buildWordIndex(
      module.id,
      [...entriesOf(module), ...(options.extraWords?.[module.id] ?? [])],
      keyOf,
      isSelected,
    );
    const script: Script = module.id === 'bn' ? 'bengali' : 'latin';
    // extraAllow joins the Allowlist of every enabled Language (spec §2.5).
    const allow = new Set([...allowOf(module), ...(options.extraAllow ?? [])].map(indexKey));
    return {
      ...rules,
      lang: module.id,
      script,
      foldKind: module.id === 'bn' ? 'bangla-fold' : 'phonetic-fold',
      words,
      longestKey: longestKeyOf(words),
      wordFilter: createKeyFilter(words.keys()),
      phrases,
      wildcards: script === 'latin' ? buildWildcardIndex(words) : new Map(),
      embedded: buildEmbeddedAutomaton(words, keyOf),
      allow,
      allowFilter: createKeyFilter(allow),
    };
  });
}

/** Only an Embedded Root is matched inside words; its Variants match whole words only. */
function buildEmbeddedAutomaton(
  words: ReadonlyMap<string, Entry>,
  keyOf: (spelling: string) => string,
): Automaton<readonly [string, Entry]> {
  const embedded: (readonly [string, readonly [string, Entry]])[] = [];
  for (const [key, entry] of words) {
    if (entry.embedded === true && key === keyOf(entry.root)) embedded.push([key, [key, entry]]);
  }
  return createAutomaton(embedded);
}

function longestKeyOf(words: ReadonlyMap<string, Entry>): number {
  let longest = 0;
  for (const key of words.keys()) longest = Math.max(longest, key.length);
  return longest;
}

function buildWildcardIndex(words: ReadonlyMap<string, Entry>): Map<number, [string, Entry][]> {
  const buckets = new Map<number, [string, Entry][]>();
  for (const [key, entry] of words) {
    if (key.length < 4) continue;
    const bucket = buckets.get(key.length);
    if (bucket === undefined) buckets.set(key.length, [[key, entry]]);
    else bucket.push([key, entry]);
  }
  return buckets;
}

/**
 * Word and Phrase indexes: index key of each Root and Variant → its Entry. Later Entries
 * replace earlier ones with the same key, so extraWords override built-in Entries; the
 * option filter runs afterwards on what is left. Keys with a space are Phrases.
 */
function buildWordIndex(
  lang: LangId,
  entries: readonly Entry[],
  keyOf: (spelling: string) => string,
  isSelected: (entry: Entry) => boolean,
): { words: Map<string, Entry>; phrases: Map<string, Phrase[]> } {
  const index = new Map<string, Entry>();
  for (const entry of entries) {
    validateEntry(entry, lang);
    for (const spelling of [entry.root, ...(entry.variants ?? [])]) {
      index.set(keyOf(spelling), entry);
    }
  }
  const words = new Map<string, Entry>();
  const phrases = new Map<string, Phrase[]>();
  for (const [key, entry] of index) {
    if (!isSelected(entry)) continue;
    if (!key.includes(' ')) {
      words.set(key, entry);
      continue;
    }
    const phrase: Phrase = { words: key.split(' '), entry };
    const first = phrase.words[0] as string;
    const bucket = phrases.get(first);
    if (bucket === undefined) phrases.set(first, [phrase]);
    else bucket.push(phrase);
  }
  return { words, phrases };
}

/** Index key of a spelling: normalized exactly like input text (spec §4.3, §5.2). */
function indexKey(spelling: string): string {
  return normalize(spelling).norm;
}

/** Rejects an Entry the engine cannot index (spec §2.6). */
function validateEntry(entry: Entry, lang: LangId): void {
  if (typeof entry.root !== 'string' || indexKey(entry.root).trim() === '') {
    throw new TypeError(
      `createFilter: an Entry needs a non-empty root, got ${describe(entry.root)}`,
    );
  }
  assertSeverity(entry.severity, `Entry ${describe(entry.root)}`);
  assertCategory(entry.category, `Entry ${describe(entry.root)}`);
  if (entry.embedded === true && isPhrase(entry.root)) {
    throw new TypeError(`createFilter: Phrase Entry ${describe(entry.root)} cannot be embedded`);
  }
  if (entry.embedded === true && !meetsEmbeddedFloor(entry.root, lang)) {
    throw new TypeError(
      `createFilter: Embedded ${lang} Entry ${describe(entry.root)} is below the floor ` +
        '(4 Latin letters, or 2 Clusters for bn)',
    );
  }
}

/** A root containing whitespace is a Phrase Entry. */
function isPhrase(root: string): boolean {
  return /\s/u.test(indexKey(root).trim());
}

/** Embedded floor, counted on the Root as written (spec §4.4). */
function meetsEmbeddedFloor(root: string, lang: LangId): boolean {
  if (lang === 'bn') return clusters(root).length >= 2;
  return (root.match(LATIN_LETTERS) ?? []).length >= 4;
}

function assertSeverity(value: unknown, where: string): asserts value is Severity {
  if (!(SEVERITIES as readonly unknown[]).includes(value)) {
    throw new TypeError(`createFilter: invalid Severity ${describe(value)} in ${where}`);
  }
}

function assertCategory(value: unknown, where: string): asserts value is Category {
  if (!(CATEGORIES as readonly unknown[]).includes(value)) {
    throw new TypeError(`createFilter: invalid Category ${describe(value)} in ${where}`);
  }
}

function isLangId(value: unknown): value is LangId {
  return typeof value === 'string' && (LANG_IDS as readonly string[]).includes(value);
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
          "Import one from 'thamen-bhai/en', 'thamen-bhai/bn', 'thamen-bhai/banglish' or 'thamen-bhai/hinglish'.",
      );
    }
  }
}

function validateExtraWordLanguages(
  extraWords: FilterOptions['extraWords'],
  languages: readonly LanguageModule[],
): void {
  if (extraWords === undefined) return;
  for (const id of Object.keys(extraWords)) {
    if (!isLangId(id)) {
      throw new TypeError(`createFilter: unknown LangId ${JSON.stringify(id)} in extraWords`);
    }
    if (!languages.some((module) => module.id === id)) {
      throw new TypeError(
        `createFilter: extraWords for ${JSON.stringify(id)}, which is not enabled`,
      );
    }
  }
}

/** A short description of a value for error messages. */
export function describe(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'string') return JSON.stringify(value);
  return typeof value;
}
