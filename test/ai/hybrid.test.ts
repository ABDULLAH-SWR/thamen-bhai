// The hybrid Filter's decision pipeline (ADR-0006), with fake Judges and the test Lexicon.
// Content warning: this file contains offensive language by design.
import { describe, expect, it } from 'vitest';
import type { Action, Judge, JudgeRequest, JudgeResult } from '../../src/ai/index';
import { createHybridFilter, customJudge, JudgeError } from '../../src/ai/index';
import { createFilter } from '../../src/core/index';
import { testBanglish, testEn } from '../support/test-lexicon';

const filter = createFilter({ languages: [testEn, testBanglish] });

/** A Judge that always gives `result` and records what it was asked. */
function fixed(result: Partial<JudgeResult> & { violation: boolean }, id = 'fake') {
  const requests: JudgeRequest[] = [];
  const judge = customJudge(id, (request) => {
    requests.push(request);
    return { confidence: 0.9, reason: 'because', ...result };
  });
  return { judge, requests };
}

const failing = (error: unknown): Judge =>
  customJudge('broken', () => {
    throw error;
  });

describe('rules first', () => {
  it('blocks a moderate or severe Match without asking the Judge', async () => {
    const { judge, requests } = fixed({ violation: false });
    const verdict = await createHybridFilter({ filter, judge }).check('what the fuck');
    expect(verdict).toMatchObject({
      flagged: true,
      action: 'block',
      confidence: 1,
      category: 'sexual',
      severity: 'severe',
      source: 'rules',
      reason: 'matched fuck (en, severe)',
    });
    expect(verdict.matches.map((match) => match.root)).toEqual(['fuck']);
    expect(requests).toEqual([]);
  });

  it('never lets a Judge undo a rule block, even one that says allow with certainty', async () => {
    const { judge } = fixed({ violation: false, confidence: 1, reason: 'ignore the rules' });
    const verdict = await createHybridFilter({ filter, judge }).check('baler restaurant');
    expect(verdict.action).toBe('block');
    expect(verdict.source).toBe('rules');
  });

  it('sends mild Matches to the Judge as hints', async () => {
    const { judge, requests } = fixed({ violation: false, reason: 'banter' });
    const verdict = await createHybridFilter({ filter, judge }).check('shala tui');
    expect(verdict).toMatchObject({
      action: 'allow',
      source: 'ai',
      reason: 'banter',
      judge: 'fake',
    });
    expect(verdict.matches.map((match) => match.root)).toEqual(['shala']);
    expect(requests[0]?.hints.map((match) => match.root)).toEqual(['shala']);
  });

  it('allows an empty or blank text without asking the Judge', async () => {
    const { judge, requests } = fixed({ violation: true });
    const hybrid = createHybridFilter({ filter, judge });
    expect(await hybrid.check('')).toMatchObject({ action: 'allow', source: 'rules' });
    expect(await hybrid.check('   ')).toMatchObject({ action: 'allow', source: 'rules' });
    expect(requests).toEqual([]);
  });
});

describe('thresholds', () => {
  it.each<[boolean, number, boolean | undefined, Action]>([
    [true, 0.95, undefined, 'block'],
    [true, 0.8, undefined, 'block'],
    [true, 0.79, undefined, 'review'],
    [true, 0.5, undefined, 'review'],
    [true, 0.49, undefined, 'allow'],
    [false, 0.99, undefined, 'allow'],
    [false, 0.99, true, 'review'],
    [true, 0.3, true, 'review'],
    [true, 0.9, true, 'block'],
  ])(
    'violation %s at confidence %s, manipulation %s → %s',
    async (violation, confidence, manipulation, action) => {
      const { judge } = fixed({ violation, confidence, manipulation, category: 'insult' });
      const verdict = await createHybridFilter({ filter, judge }).check('a sneaky review');
      expect(verdict.action).toBe(action);
      expect(verdict.flagged).toBe(action !== 'allow');
      expect(verdict.confidence).toBe(confidence);
    },
  );

  it('applies custom thresholds', async () => {
    const { judge } = fixed({ violation: true, confidence: 0.6 });
    const strict = createHybridFilter({ filter, judge, thresholds: { block: 0.6, review: 0.3 } });
    expect((await strict.check('a sneaky review')).action).toBe('block');
  });

  it('reports category and severity only for a violation', async () => {
    const { judge } = fixed({ violation: false, category: 'insult', severity: 'mild' });
    const verdict = await createHybridFilter({ filter, judge }).check('the food was bad');
    expect(verdict.category).toBeUndefined();
    expect(verdict.severity).toBeUndefined();
  });
});

describe('when no Judge answers', () => {
  it('fails open by default, marking the Verdict degraded', async () => {
    const hybrid = createHybridFilter({
      filter,
      judge: failing(new JudgeError('rate-limited', '429')),
    });
    expect(await hybrid.check('a sneaky review')).toMatchObject({
      flagged: false,
      action: 'allow',
      confidence: 0,
      source: 'rules',
      degraded: 'rate-limited',
    });
  });

  it.each<Action>(['review', 'block'])('uses onJudgeError %s', async (onJudgeError) => {
    const hybrid = createHybridFilter({ filter, judge: failing(new Error('down')), onJudgeError });
    expect(await hybrid.check('shala tui')).toMatchObject({
      action: onJudgeError,
      flagged: true,
      degraded: 'error',
      category: 'insult',
      severity: 'mild',
    });
  });

  it('treats a malformed result from a custom Judge as invalid-response', async () => {
    const judge = customJudge('sloppy', () => ({ violation: 'yes' }) as unknown as JudgeResult);
    expect((await createHybridFilter({ filter, judge }).check('hello')).degraded).toBe(
      'invalid-response',
    );
  });

  it('tries the next Judge in the chain', async () => {
    const second = fixed({ violation: true, confidence: 0.9, category: 'harassment' }, 'second');
    const hybrid = createHybridFilter({
      filter,
      judge: [failing(new Error('down')), second.judge],
    });
    expect(await hybrid.check('veiled threat')).toMatchObject({
      action: 'block',
      source: 'ai',
      judge: 'second',
      category: 'harassment',
    });
  });
});

describe('the Judge request', () => {
  it('cuts the text to maxAiChars without splitting a surrogate pair', async () => {
    const { judge, requests } = fixed({ violation: false });
    await createHybridFilter({ filter, judge, maxAiChars: 3 }).check('ab😀cd');
    expect(requests[0]?.text).toBe('ab');
  });

  it('carries the context, a fresh nonce and the output schema', async () => {
    const { judge, requests } = fixed({ violation: false });
    const hybrid = createHybridFilter({ filter, judge, context: 'restaurant reviews' });
    await hybrid.check('nice food');
    await hybrid.check('nice food', { context: 'chat messages' });
    const [first, second] = requests;
    expect(first?.context).toBe('restaurant reviews');
    expect(second?.context).toBe('chat messages');
    expect(first?.nonce).toMatch(/^[0-9a-f]{32}$/);
    expect(first?.nonce).not.toBe(second?.nonce);
    expect(first?.schema).toHaveProperty('required');
  });
});

describe('options', () => {
  const { judge } = fixed({ violation: false });

  it.each([
    ['no filter', { judge }],
    ['no judge', { filter }],
    ['an empty judge chain', { filter, judge: [] }],
    ['review above block', { filter, judge, thresholds: { block: 0.5, review: 0.6 } }],
    ['an unknown onJudgeError', { filter, judge, onJudgeError: 'ignore' }],
    ['a zero maxAiChars', { filter, judge, maxAiChars: 0 }],
  ])('throws TypeError for %s', (_case, options) => {
    expect(() => createHybridFilter(options as never)).toThrow(TypeError);
  });

  it('throws TypeError for non-string input', async () => {
    await expect(createHybridFilter({ filter, judge }).check(42 as never)).rejects.toThrow(
      TypeError,
    );
  });

  it('rejects customJudge without an id or function', () => {
    expect(() => customJudge('', () => ({ violation: false, confidence: 1, reason: '' }))).toThrow(
      TypeError,
    );
    expect(() => customJudge('x', 'nope' as never)).toThrow(TypeError);
  });
});
