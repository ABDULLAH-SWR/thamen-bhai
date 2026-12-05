// Runtime smoke check (spec §9.1.4): imports the packed package and runs check() once.
// The same check runs on Node, Bun, Deno and workerd; it throws on any wrong answer.
// Content warning: the checks use shipped Lexicon Entries, which are offensive by design.
import { check, createFilter, find } from 'thamen-bhai';
import { createHybridFilter, customJudge, groq } from 'thamen-bhai/ai';
import { createFilter as createCoreFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';
import { hinglish } from 'thamen-bhai/hinglish';

function expectEqual(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(
      `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

/**
 * An OpenAI-compatible endpoint, offline: it answers with a Response built by the runtime,
 * repeating the nonce from the request, so the adapter runs end to end without a network.
 */
async function offlineFetch(_url, init) {
  const body = JSON.parse(init.body);
  const id = /<<<CONTENT ([0-9a-f]{32})>>>/.exec(body.messages[1].content)[1];
  const content = JSON.stringify({
    id,
    violation: true,
    category: 'harassment',
    severity: 'moderate',
    target: 'person',
    confidence: 0.9,
    reason: 'mocks the waiter',
    manipulation: false,
  });
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    headers: { 'content-type': 'application/json' },
  });
}

/** Runs the smoke check against real shipped Entries and resolves 'ok', or rejects. */
export async function smoke() {
  expectEqual('default check, clean text', check('hello there, balti ta dao'), false);
  expectEqual('default check, en', check('what the f*ck'), true);
  expectEqual('default find, banglish', find('oi khanki')[0]?.root, 'khanki');
  expectEqual('default find, hinglish', find('abe lodu')[0]?.root, 'lund');
  expectEqual('main entry, bn only', createFilter({ languages: ['bn'] }).check('ওই খানকি'), true);
  const core = createCoreFilter({ languages: [en] });
  expectEqual('core entry', core.clean('you SHIT!'), 'you ****!');
  expectEqual('core entry, no banglish module', core.check('oi khanki'), false);
  const coreHinglish = createCoreFilter({ languages: [hinglish] });
  expectEqual('core entry, hinglish module', coreHinglish.check('kamine log'), true);

  const filter = createFilter();
  const rules = createHybridFilter({
    filter,
    judge: customJudge('never', () => {
      throw new Error('a rule block must not ask the Judge');
    }),
  });
  expectEqual('hybrid, rule block', (await rules.check('baler restaurant')).source, 'rules');
  const ai = createHybridFilter({
    filter,
    judge: groq({ apiKey: 'offline', model: 'smoke', fetch: offlineFetch }),
    context: 'restaurant reviews',
  });
  const verdict = await ai.check('the waiter looks like a clown');
  expectEqual('hybrid, ai action', verdict.action, 'block');
  expectEqual('hybrid, ai judge', verdict.judge, 'groq:smoke');
  expectEqual('hybrid, cache', (await ai.check('The waiter looks like a clown')).cached, true);
  return 'ok';
}
