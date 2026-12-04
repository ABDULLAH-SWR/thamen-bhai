import { describe, expect, it } from 'vitest';
import { createFilter as createCoreFilter } from '../../src/core/index';
import type {
  Category,
  Entry,
  Filter,
  LangId,
  LanguageModule,
  Severity,
} from '../../src/core/types';
import { createFilter } from '../../src/index';
import { banglish } from '../../src/languages/banglish';
import { bn } from '../../src/languages/bn';
import { en } from '../../src/languages/en';
import { testBanglish, testBn, testEn } from '../support/test-lexicon';

const filters: [string, Filter][] = [
  ['main entry', createFilter()],
  ['core entry', createCoreFilter({ languages: [en, bn, banglish] })],
];

const nonStrings: [label: string, input: unknown][] = [
  ['undefined', undefined],
  ['null', null],
  ['a number', 42],
  ['a boolean', true],
  ['an object', {}],
  ['an array', []],
  ['a symbol', Symbol('text')],
];

describe.each(filters)('Filter from the %s', (_, filter) => {
  it('returns false from check for an empty string', () => {
    expect(filter.check('')).toBe(false);
  });

  it('returns [] from find for an empty string', () => {
    expect(filter.find('')).toEqual([]);
  });

  it("returns '' from clean for an empty string", () => {
    expect(filter.clean('')).toBe('');
  });

  it.each(nonStrings)('throws TypeError from check for %s', (_label, input) => {
    expect(() => filter.check(input as string)).toThrow(TypeError);
  });

  it.each(nonStrings)('throws TypeError from find for %s', (_label, input) => {
    expect(() => filter.find(input as string)).toThrow(TypeError);
  });

  it.each(nonStrings)('throws TypeError from clean for %s', (_label, input) => {
    expect(() => filter.clean(input as string)).toThrow(TypeError);
  });

  it('is immutable', () => {
    expect(Object.isFrozen(filter)).toBe(true);
  });
});

describe('createFilter', () => {
  it('throws TypeError on the main entry for an unknown LangId', () => {
    expect(() => createFilter({ languages: ['fr' as LangId] })).toThrow(TypeError);
  });

  it('throws TypeError on the core entry for a Language name given as a string', () => {
    expect(() => createCoreFilter({ languages: ['en' as unknown as LanguageModule] })).toThrow(
      TypeError,
    );
  });

  it('throws TypeError on the core entry when languages is missing', () => {
    expect(() => createCoreFilter({} as { languages: LanguageModule[] })).toThrow(TypeError);
  });
});

describe('find with the test Lexicon', () => {
  it('reports a whole-word Match with its span, text and Entry data', () => {
    const filter = createCoreFilter({ languages: [testEn] });
    expect(filter.find('well fuck that')).toEqual([
      {
        start: 5,
        end: 9,
        text: 'fuck',
        root: 'fuck',
        lang: 'en',
        severity: 'severe',
        category: 'sexual',
      },
    ]);
  });

  it('answers check with true for a Match and false otherwise', () => {
    const filter = createCoreFilter({ languages: [testEn] });
    expect(filter.check('well fuck that')).toBe(true);
    expect(filter.check('well, that is fine')).toBe(false);
  });

  it('reports the span and text of the original input, not the normalized text', () => {
    const filter = createCoreFilter({ languages: [testEn] });
    const [match] = filter.find('Well, ＦＵＣＫ.');
    expect(match).toMatchObject({ start: 6, end: 10, text: 'ＦＵＣＫ', root: 'fuck' });
  });

  it('matches a Variant and reports its Entry Root', () => {
    const filter = createCoreFilter({ languages: [testEn] });
    expect(filter.find('oh shyt')).toMatchObject([{ text: 'shyt', root: 'shit' }]);
  });

  it('matches a short Root as a whole word but never inside a larger word', () => {
    const filter = createCoreFilter({ languages: [testEn, testBanglish] });
    expect(filter.find('global balcony Iqbal')).toEqual([]);
    expect(filter.find('ki bal')).toMatchObject([{ text: 'bal', root: 'bal', lang: 'banglish' }]);
  });
});

describe('Filter options', () => {
  it('drops Entries below minSeverity', () => {
    const filter = createCoreFilter({ languages: [testEn], minSeverity: 'moderate' });
    expect(filter.find('damn this shit').map((match) => match.root)).toEqual(['shit']);
  });

  it('keeps only Entries in the listed categories', () => {
    const filter = createCoreFilter({ languages: [testEn], categories: ['sexual', 'religious'] });
    expect(filter.find('damn this shit, fuck').map((match) => match.root)).toEqual([
      'damn',
      'fuck',
    ]);
  });

  it('removes an excluded Root, with its Variants, regardless of casing', () => {
    const filter = createCoreFilter({ languages: [testEn], exclude: ['FUCK'] });
    expect(filter.find('fuck fuk shit').map((match) => match.root)).toEqual(['shit']);
  });

  it('applies an Exclusion written in another composition, and ignores Variants', () => {
    const filter = createCoreFilter({ languages: [testEn], exclude: ['ｓｈｉｔ', 'fuk'] });
    expect(filter.find('fuck fuk shit').map((match) => match.root)).toEqual(['fuck', 'fuck']);
  });

  it('adds extraWords to an enabled Language', () => {
    const filter = createCoreFilter({
      languages: [testEn],
      extraWords: { en: [{ root: 'frick', severity: 'mild', category: 'insult' }] },
    });
    expect(filter.find('oh frick')).toMatchObject([{ text: 'frick', root: 'frick', lang: 'en' }]);
  });

  it('lets an extraWords Entry replace a built-in Entry with the same key', () => {
    const filter = createCoreFilter({
      languages: [testEn],
      minSeverity: 'severe',
      extraWords: { en: [{ root: 'damn', severity: 'severe', category: 'insult' }] },
    });
    expect(filter.find('damn')).toMatchObject([
      { root: 'damn', severity: 'severe', category: 'insult' },
    ]);
  });

  it('throws TypeError for an unknown minSeverity', () => {
    expect(() =>
      createCoreFilter({ languages: [testEn], minSeverity: 'extreme' as Severity }),
    ).toThrow(TypeError);
  });

  it('throws TypeError for an unknown Category in categories', () => {
    expect(() =>
      createCoreFilter({ languages: [testEn], categories: ['spam' as Category] }),
    ).toThrow(TypeError);
  });

  it('throws TypeError for extraWords of a Language that is not enabled', () => {
    expect(() =>
      createCoreFilter({
        languages: [testEn],
        extraWords: { banglish: [{ root: 'bokachoda', severity: 'severe', category: 'insult' }] },
      }),
    ).toThrow(TypeError);
  });
});

describe('Entry validation', () => {
  const withExtra = (entry: Entry) => () =>
    createCoreFilter({ languages: [testEn], extraWords: { en: [entry] } });

  it.each([
    ['an unknown Severity', { root: 'frick', severity: 'extreme', category: 'insult' }],
    ['an unknown Category', { root: 'frick', severity: 'mild', category: 'spam' }],
    [
      'an inherited property name as Severity',
      { root: 'frick', severity: 'toString', category: 'insult' },
    ],
    ['an empty root', { root: '', severity: 'mild', category: 'insult' }],
    ['a whitespace-only root', { root: '  ', severity: 'mild', category: 'insult' }],
    [
      'an Embedded Phrase Entry',
      { root: 'son of a bitch', severity: 'severe', category: 'insult', embedded: true },
    ],
  ])('throws TypeError for %s', (_label, entry) => {
    expect(withExtra(entry as Entry)).toThrow(TypeError);
  });

  const embedded = (lang: LangId, root: string) => () =>
    createCoreFilter({
      languages: [testEn, testBanglish, testBn],
      extraWords: { [lang]: [{ root, severity: 'severe', category: 'sexual', embedded: true }] },
    });

  it.each([
    ['en', 'fuk'],
    ['banglish', 'bal'],
    ['bn', 'চ'],
  ] as const)('throws TypeError for a %s Embedded Entry below the floor: %s', (lang, root) => {
    expect(embedded(lang, root)).toThrow(TypeError);
  });

  it.each([
    ['en', 'fuck'],
    ['bn', 'চুদ'],
  ] as const)('accepts a %s Embedded Entry at the floor: %s', (lang, root) => {
    expect(embedded(lang, root)).not.toThrow();
  });
});
