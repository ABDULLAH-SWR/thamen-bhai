import { rolldown } from 'rolldown';
import { build } from 'tsdown';
import { beforeAll, describe, expect, it } from 'vitest';
import packageJson from '../../package.json?raw';
import { entriesOf } from '../../src/core/language';
import type { LanguageModule } from '../../src/core/types';
import { banglish } from '../../src/languages/banglish';
import { bn } from '../../src/languages/bn';
import { hinglish } from '../../src/languages/hinglish';
import tsdownConfig from '../../tsdown.config';

/**
 * The package is built here with tsdown.config.ts (JavaScript only), apart from the real
 * dist/, so the test checks what tsdown actually emits, shared chunks included. The config
 * is imported (Vitest compiles it) and passed with `config: false`: on Node 20, which cannot
 * run TypeScript, tsdown would otherwise need the `unrun` loader to read the file.
 */
const OUT_DIR = 'node_modules/.cache/thamen-bhai-tree-shaking';

type Condition = 'import' | 'require';
const { name, exports: exportMap } = JSON.parse(packageJson) as {
  name: string;
  exports: Record<string, string | Record<Condition, { default: string }>>;
};

/** Every subpath with code, as `exports` lists it: `.`, `./core`, `./en`, … */
const SUBPATHS = Object.keys(exportMap).filter((subpath) => subpath !== './package.json');

/** The built file a subpath's condition points to, in OUT_DIR in place of dist/. */
function builtFile(subpath: string, condition: Condition): string {
  const target = exportMap[subpath];
  if (typeof target !== 'object') throw new Error(`exports[${subpath}] has no conditions`);
  const file = target[condition].default;
  if (!file.startsWith('./dist/')) throw new Error(`exports[${subpath}] is outside dist/`);
  return `./${OUT_DIR}/${file.slice('./dist/'.length)}`;
}

/** Bundles `source` as an app would, with tree-shaking on, and returns the output code. */
async function bundle(source: string): Promise<string> {
  const app = await rolldown({
    input: 'app.js',
    logLevel: 'silent',
    plugins: [
      {
        name: 'app-and-package',
        resolveId(id) {
          if (id === 'app.js') return id;
          // `thamen-bhai/core` → exports['./core'], as Node and bundlers resolve it.
          const subpath = id === name ? '.' : `.${id.slice(name.length)}`;
          if (!id.startsWith(name) || exportMap[subpath] === undefined) return null;
          // Resolved from the project root, where Vitest runs.
          return this.resolve(builtFile(subpath, 'import'));
        },
        load(id) {
          return id === 'app.js' ? source : null;
        },
      },
    ],
  });
  // Comments are stripped as in a production build; only code and data can leak.
  const { output } = await app.generate({ format: 'esm', comments: false });
  await app.close();
  return output.map((chunk) => (chunk.type === 'chunk' ? chunk.code : '')).join('\n');
}

/**
 * Strings that only the bn, banglish or hinglish module carries: every Root and Variant of its shipped
 * Lexicon, and its suffix rules. Bengali script alone is no marker, because the core engine
 * segments Bengali text itself.
 */
const lexicon = (module: LanguageModule) =>
  entriesOf(module).flatMap((entry) => [entry.root, ...(entry.variants ?? [])]);
const MARKERS = [
  ...lexicon(bn),
  ...lexicon(banglish),
  ...lexicon(hinglish),
  'গুলো', // bn suffix rules
  'দের',
  'gulo', // banglish suffix rules
  'gula',
  'iyon', // hinglish suffix rules
];

/** Strings that only the AI layer carries: its prompt frame and provider endpoints. */
const AI_MARKERS = ['<<<CONTENT', 'chat/completions', 'generateContent', 'x-goog-api-key'];

/**
 * The markers that appear in `code` as whole string literals. A bare substring test would
 * report short Roots such as `gu` inside engine identifiers.
 */
function bnOrBanglishLeaks(code: string): string[] {
  return MARKERS.filter((marker) =>
    ['"', "'", '`'].some((quote) => code.includes(`${quote}${marker}${quote}`)),
  );
}

/**
 * tsdown supports Node ^22.18 and later only (its `engines`); on Node 20 its build() fails.
 * Node 22 and 24 run this check in CI, and Node 20 still runs every library test.
 */
const nodeVersion = (globalThis as { process?: { versions?: { node?: string } } }).process?.versions
  ?.node;
const [major = 0, minor = 0] = (nodeVersion ?? '0.0').split('.').map(Number);
const TSDOWN_SUPPORTED = major > 22 || (major === 22 && minor >= 18);

describe.skipIf(!TSDOWN_SUPPORTED)('tree-shaking of the built package', () => {
  beforeAll(async () => {
    await build({
      ...tsdownConfig,
      config: false,
      outDir: OUT_DIR,
      dts: false,
      logLevel: 'silent',
    });
  }, 60_000);

  it('builds the import and require file of every subpath in exports', async () => {
    expect(SUBPATHS).toEqual(['.', './core', './en', './bn', './banglish', './hinglish', './ai']);
    const files = SUBPATHS.flatMap((subpath) => [
      builtFile(subpath, 'import'),
      builtFile(subpath, 'require'),
    ]);
    // Bundling fails if any of them is missing.
    const check = await rolldown({ input: files, logLevel: 'silent' });
    const { output } = await check.generate({ format: 'esm' });
    await check.close();
    expect(output.filter((chunk) => chunk.type === 'chunk' && chunk.isEntry)).toHaveLength(
      files.length,
    );
  }, 30_000);

  it('drops the bn, banglish and hinglish modules from an app that imports only core and en', async () => {
    const code = await bundle(
      [
        "import { createFilter } from 'thamen-bhai/core';",
        "import { en } from 'thamen-bhai/en';",
        'export const filter = createFilter({ languages: [en] });',
      ].join('\n'),
    );
    expect(code).toContain('createFilter');
    expect(bnOrBanglishLeaks(code)).toEqual([]);
  }, 30_000);

  it('keeps them in an app that imports the main entry, so the check above can fail', async () => {
    const code = await bundle(
      "import { createFilter } from 'thamen-bhai';\nexport const filter = createFilter();",
    );
    // Every marker is found, so each one is a real test of the bundle above.
    expect(MARKERS.length).toBeGreaterThan(100);
    expect(bnOrBanglishLeaks(code)).toEqual(MARKERS);
  }, 30_000);

  it('keeps the AI layer out of an app that imports only the main entry', async () => {
    const code = await bundle(
      "import { createFilter } from 'thamen-bhai';\nexport const filter = createFilter();",
    );
    expect(code).toContain('createFilter');
    expect(AI_MARKERS.filter((marker) => code.includes(marker))).toEqual([]);
  }, 30_000);

  it('bundles no Lexicon into an app that imports only the AI layer', async () => {
    const code = await bundle(
      [
        "import { createHybridFilter, gemini, groq } from 'thamen-bhai/ai';",
        'export const make = (filter) =>',
        "  createHybridFilter({ filter, judge: [gemini({ apiKey: 'k', model: 'm' }), groq({ apiKey: 'k', model: 'm' })] });",
      ].join('\n'),
    );
    // Every AI marker is found, so the check above is a real test.
    expect(AI_MARKERS.filter((marker) => code.includes(marker))).toEqual(AI_MARKERS);
    expect(bnOrBanglishLeaks(code)).toEqual([]);
    expect(code).not.toContain('madarchod');
  }, 30_000);
});
