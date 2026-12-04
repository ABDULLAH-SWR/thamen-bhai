import { rolldown } from 'rolldown';
import { describe, expect, it } from 'vitest';
import { entriesOf } from '../../src/core/language';
import type { LanguageModule } from '../../src/core/types';
import { banglish } from '../../src/languages/banglish';
import { bn } from '../../src/languages/bn';

/** The package's subpaths, served from source as tsdown builds them (tsdown.config.ts). */
const SUBPATHS: Record<string, string> = {
  'thamen-bhai': './src/index.ts',
  'thamen-bhai/core': './src/core/index.ts',
  'thamen-bhai/en': './src/languages/en.ts',
  'thamen-bhai/bn': './src/languages/bn.ts',
  'thamen-bhai/banglish': './src/languages/banglish.ts',
};

/** Bundles `source` as an app would, with tree-shaking on, and returns the output code. */
async function bundle(source: string): Promise<string> {
  const build = await rolldown({
    input: 'app.js',
    logLevel: 'silent',
    plugins: [
      {
        name: 'app-and-package',
        resolveId(id) {
          if (id === 'app.js') return id;
          const path = SUBPATHS[id];
          // Resolved from the project root, where Vitest runs.
          return path === undefined ? null : this.resolve(path);
        },
        load(id) {
          return id === 'app.js' ? source : null;
        },
      },
    ],
  });
  // Comments are stripped as in a production build; only code and data can leak.
  const { output } = await build.generate({ format: 'esm', comments: false });
  await build.close();
  return output.map((chunk) => (chunk.type === 'chunk' ? chunk.code : '')).join('\n');
}

/**
 * Strings that only the bn or banglish module carries: its Lexicon and its rules. Bengali
 * script alone is no marker, because the core engine segments Bengali text itself.
 */
function bnOrBanglishLeaks(code: string): string[] {
  const lexicon = (module: LanguageModule) =>
    entriesOf(module).flatMap((entry) => [entry.root, ...(entry.variants ?? [])]);
  const markers = [
    ...lexicon(bn),
    ...lexicon(banglish),
    'গুলো', // bn suffix rules
    'দের',
    'gulo', // banglish suffix rules
    'gula',
  ];
  return markers.filter((marker) => code.includes(marker));
}

describe('tree-shaking', () => {
  it('drops the bn and banglish modules from an app that imports only core and en', async () => {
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
    expect(bnOrBanglishLeaks(code)).toEqual(expect.arrayContaining(['গুলো', 'দের', 'gulo', 'gula']));
  }, 30_000);
});
