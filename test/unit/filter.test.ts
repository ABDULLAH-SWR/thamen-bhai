import { describe, expect, it } from 'vitest';
import { createFilter as createCoreFilter } from '../../src/core/index';
import type { Filter, LangId, LanguageModule } from '../../src/core/types';
import { createFilter } from '../../src/index';
import { banglish } from '../../src/languages/banglish';
import { bn } from '../../src/languages/bn';
import { en } from '../../src/languages/en';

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
