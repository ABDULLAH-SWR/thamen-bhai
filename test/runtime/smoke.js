// Runtime smoke check (spec §9.1.4): imports the packed package and runs check() once.
// The same check runs on Node, Bun, Deno and workerd; it throws on any wrong answer.
import { check, createFilter } from 'thamen-bhai';
import { createFilter as createCoreFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';

const zonk = [{ root: 'zonk', severity: 'mild', category: 'insult' }];

function expectEqual(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(
      `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

/** Runs the smoke check and returns 'ok', or throws. */
export function smoke() {
  expectEqual('default check', check('hello there'), false);
  expectEqual('main entry', createFilter({ extraWords: { en: zonk } }).check('you z0nk'), true);
  const core = createCoreFilter({ languages: [en], extraWords: { en: zonk } });
  expectEqual('core entry', core.clean('you ZONK!'), 'you ****!');
  return 'ok';
}
