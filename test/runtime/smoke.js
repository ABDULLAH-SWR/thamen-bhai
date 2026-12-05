// Runtime smoke check (spec §9.1.4): imports the packed package and runs check() once.
// The same check runs on Node, Bun, Deno and workerd; it throws on any wrong answer.
// Content warning: the checks use shipped Lexicon Entries, which are offensive by design.
import { check, createFilter, find } from 'thamen-bhai';
import { createFilter as createCoreFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';

function expectEqual(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(
      `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

/** Runs the smoke check against real shipped Entries and returns 'ok', or throws. */
export function smoke() {
  expectEqual('default check, clean text', check('hello there, balti ta dao'), false);
  expectEqual('default check, en', check('what the f*ck'), true);
  expectEqual('default find, banglish', find('oi khanki')[0]?.root, 'khanki');
  expectEqual('main entry, bn only', createFilter({ languages: ['bn'] }).check('ওই খানকি'), true);
  const core = createCoreFilter({ languages: [en] });
  expectEqual('core entry', core.clean('you SHIT!'), 'you ****!');
  expectEqual('core entry, no banglish module', core.check('oi khanki'), false);
  return 'ok';
}
