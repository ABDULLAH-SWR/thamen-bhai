import { describe, expect, it, vi } from 'vitest';

// Count how often the engine builds a Filter, without changing what it builds.
const built = vi.hoisted(() => ({ count: 0 }));
vi.mock('../src/core/filter', async (importOriginal) => {
  const original = await importOriginal<typeof import('../src/core/filter')>();
  return {
    ...original,
    createFilter: (...args: Parameters<typeof original.createFilter>) => {
      built.count += 1;
      return original.createFilter(...args);
    },
  };
});

describe('top-level check, find and clean', () => {
  // The first import loads every Lexicon module, which can take seconds on a loaded machine.
  it('builds no Filter on import, then builds the default Filter once on first call', async () => {
    const main = await import('../src/index');
    expect(built.count).toBe(0);

    expect(main.check('hello')).toBe(false);
    expect(built.count).toBe(1);

    expect(main.find('hello')).toEqual([]);
    expect(main.clean('hello')).toBe('hello');
    expect(main.check('again')).toBe(false);
    expect(built.count).toBe(1);
  }, 30_000);

  it('follows the empty-string and TypeError contracts', async () => {
    const main = await import('../src/index');
    expect(main.check('')).toBe(false);
    expect(main.find('')).toEqual([]);
    expect(main.clean('')).toBe('');
    expect(() => main.check(42 as unknown as string)).toThrow(TypeError);
    expect(() => main.find(null as unknown as string)).toThrow(TypeError);
    expect(() => main.clean(undefined as unknown as string)).toThrow(TypeError);
  });

  it('passes find and clean options through to the default Filter', async () => {
    const main = await import('../src/index');
    expect(main.find('hello', { explain: true })).toEqual([]);
    expect(main.clean('hello', { mask: '#', keepFirst: true })).toBe('hello');
  });
});
