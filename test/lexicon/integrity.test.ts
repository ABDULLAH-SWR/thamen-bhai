// Lexicon integrity checks (spec §9.2) on the shipped Lexicons.
// Content warning: the failure messages quote offensive language by design.
import { describe, expect, it } from 'vitest';
import { clusters } from '../../src/core/cluster';
import { createFilter as createCoreFilter } from '../../src/core/index';
import type { LanguageData } from '../../src/core/language';
import { normalize } from '../../src/core/normalize';
import type { Category, Entry, LangId, LanguageModule } from '../../src/core/types';
import { createFilter } from '../../src/index';
import { banglish } from '../../src/languages/banglish';
import { bn } from '../../src/languages/bn';
import { en } from '../../src/languages/en';
import { hinglish } from '../../src/languages/hinglish';
import banglishSuite from '../false-positives/banglish.txt?raw';
import bnSuite from '../false-positives/bn.txt?raw';
import enSuite from '../false-positives/en.txt?raw';
import hinglishSuite from '../false-positives/hinglish.txt?raw';
import { falsePositives, samples } from '../support/false-positives';

type Fixtures = Record<string, readonly string[]>;

const LANGUAGES: Record<LangId, LanguageData> = {
  en: en as LanguageData,
  bn: bn as LanguageData,
  banglish: banglish as LanguageData,
  hinglish: hinglish as LanguageData,
};
const CATEGORIES: readonly Category[] = ['sexual', 'slur', 'insult', 'religious', 'bodily'];

// Every file is found by pattern, so a new Lexicon or fixture file cannot escape the checks.
const lexiconFiles = import.meta.glob<Entry[] | string[]>('../../src/lexicon/*/*.ts', {
  eager: true,
  import: 'default',
});
const lexiconSources = import.meta.glob<string>('../../src/lexicon/*/*.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const fixtureFiles = import.meta.glob<Fixtures>('../fixtures/*/*.ts', {
  eager: true,
  import: 'default',
});

const lexiconPath = (lang: string, file: string) => `../../src/lexicon/${lang}/${file}.ts`;
const fixturePath = (lang: string, category: string) => `../fixtures/${lang}/${category}.ts`;
const entriesIn = (lang: LangId, category: Category) =>
  (lexiconFiles[lexiconPath(lang, category)] ?? []) as Entry[];

/** Every sample of the False-positive Suite, all four files. */
const SUITE = [enSuite, bnSuite, banglishSuite, hinglishSuite].flatMap(samples);

/** An Entry's index key for one spelling, as the engine builds it (spec §4.3, §5.10). */
function keyOf(lang: LangId, spelling: string): string {
  const { fold } = LANGUAGES[lang];
  return normalize(spelling)
    .norm.trim()
    .split(/\s+/u)
    .map((word) => (fold === undefined ? word : fold(word)))
    .join(' ');
}

describe.each(Object.keys(LANGUAGES) as LangId[])('Lexicon %s', (lang) => {
  const module = LANGUAGES[lang];

  it('has one file per Category plus allow.ts, and nothing else', () => {
    const files = Object.keys(lexiconFiles)
      .filter((path) => path.startsWith(`../../src/lexicon/${lang}/`))
      .sort();
    expect(files).toEqual([...CATEGORIES, 'allow'].map((file) => lexiconPath(lang, file)).sort());
  });

  it('ships every Entry of its Category files, each filed under its own Category', () => {
    // A Category file may be empty while it waits for reviewed Entries.
    for (const category of CATEGORIES) {
      const entries = entriesIn(lang, category);
      expect(entries.filter((entry) => entry.category !== category)).toEqual([]);
    }
    expect(module.entries.length).toBeGreaterThan(0);
    expect(module.entries).toEqual(CATEGORIES.flatMap((category) => entriesIn(lang, category)));
    expect(module.allow).toEqual(lexiconFiles[lexiconPath(lang, 'allow')]);
  });

  it('starts every file with the provenance header', () => {
    for (const file of [...CATEGORIES, 'allow']) {
      const lines = (lexiconSources[lexiconPath(lang, file)] ?? '').split('\n');
      expect(lines.slice(0, 3), `${lang}/${file}`).toEqual([
        `// Lexicon: ${lang}/${file}`,
        '// Content warning: this file contains offensive language by design.',
        '// Provenance: original work by contributors (see git history).',
      ]);
      expect(lines[3], `${lang}/${file}`).toMatch(
        /^\/\/ Cross-checked against \(never copied from\): \S/,
      );
    }
  });

  it('has no duplicate index key among its Roots and Variants', () => {
    const owners = new Map<string, string[]>();
    for (const entry of module.entries) {
      for (const spelling of [entry.root, ...(entry.variants ?? [])]) {
        const key = keyOf(lang, spelling);
        owners.set(key, [...(owners.get(key) ?? []), spelling]);
      }
    }
    const duplicates = [...owners.values()].filter((spellings) => spellings.length > 1);
    expect(duplicates).toEqual([]);
  });

  it('keeps every Embedded Entry a single word at or above the floor', () => {
    const embedded = module.entries.filter((entry) => entry.embedded === true);
    const belowFloor = embedded.filter((entry) =>
      lang === 'bn'
        ? clusters(entry.root).length < 2
        : (entry.root.match(/\p{Script=Latin}/gu) ?? []).length < 4,
    );
    expect(embedded.filter((entry) => /\s/u.test(entry.root.trim()))).toEqual([]);
    expect(belowFloor).toEqual([]);
  });

  it('lists only real collisions on allow.ts: each one, removed, lets a sample match', () => {
    for (const word of module.allow ?? []) {
      expect(word, 'allow.ts words are written as the Allowlist set keys them').toBe(
        normalize(word).norm,
      );
      const without: LanguageModule = {
        ...module,
        allow: (module.allow ?? []).filter((allowed) => allowed !== word),
      } as LanguageData;
      const others = Object.values(LANGUAGES).filter((other) => other.id !== lang);
      const filter = createCoreFilter({ languages: [without, ...others] });
      expect(falsePositives(filter, SUITE), `${lang} allow.ts: ${word}`).not.toEqual([]);
    }
  });
});

describe.each(
  (Object.keys(LANGUAGES) as LangId[]).flatMap((lang) =>
    CATEGORIES.map((category) => [lang, category] as const),
  ),
)('fixtures %s/%s', (lang, category) => {
  const entries = entriesIn(lang, category);
  const fixtures = fixtureFiles[fixturePath(lang, category)] ?? {};
  // The Entry's own Language must catch the sentence with that Entry. In the default Filter,
  // another Language may win the same span: hinglish shares Roots such as chutiya with
  // banglish, which ranks first (spec §5.11.3), so there any Match is enough.
  const own = createCoreFilter({ languages: [LANGUAGES[lang]] });
  const all = createFilter();

  it('has positive sentences for exactly the Roots of its Lexicon file', () => {
    const roots = entries.map((entry) => entry.root).sort();
    expect(Object.keys(fixtures).sort()).toEqual(roots);
    for (const root of roots) expect(fixtures[root]?.length, root).toBeGreaterThan(0);
  });

  it('gives a Match with the Entry and its Language for every sentence', () => {
    const misses: string[] = [];
    for (const [root, sentences] of Object.entries(fixtures)) {
      for (const sentence of sentences) {
        const found = own.find(sentence);
        if (!found.some((match) => match.root === root && match.lang === lang)) {
          misses.push(`${root}: ${sentence} → ${JSON.stringify(found.map((m) => m.root))}`);
        } else if (!all.check(sentence)) {
          misses.push(`${root}: ${sentence} → no Match with the default Filter`);
        }
      }
    }
    expect(misses).toEqual([]);
  });
});
