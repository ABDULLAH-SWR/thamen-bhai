import { describe, expect, it } from 'vitest';
import * as core from '../src/core/index';
import * as main from '../src/index';
import { banglish } from '../src/languages/banglish';
import { bn } from '../src/languages/bn';
import { en } from '../src/languages/en';

describe('entry points', () => {
  it('exports createFilter from the main entry', () => {
    expect(main.createFilter).toBeTypeOf('function');
  });

  it('exports createFilter from the core entry', () => {
    expect(core.createFilter).toBeTypeOf('function');
  });

  it('exports a Language module from each Language entry', () => {
    expect(en.id).toBe('en');
    expect(bn.id).toBe('bn');
    expect(banglish.id).toBe('banglish');
  });
});
