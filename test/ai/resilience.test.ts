// Timeouts, aborts, retries, the fallback chain, the circuit breaker and the cache (ADR-0006).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CachedJudgement, Judge, JudgeResult, VerdictCache } from '../../src/ai/index';
import { createHybridFilter, customJudge, groq, JudgeError } from '../../src/ai/index';
import { runtime } from '../../src/ai/runtime';
import { createFilter } from '../../src/core/index';
import { fakeFetch, hangingFetch } from '../support/fake-fetch';
import { testEn } from '../support/test-lexicon';

const filter = createFilter({ languages: [testEn] });
const OK: JudgeResult = { violation: false, confidence: 0.9, reason: 'fine' };

/** A Judge that answers from `script` in order (the last entry repeats) and counts calls. */
function scripted(id: string, ...script: (JudgeResult | Error | 'hang')[]) {
  let calls = 0;
  const judge = customJudge(id, () => {
    const step = script[Math.min(calls, script.length - 1)];
    calls++;
    if (step === 'hang') return new Promise<JudgeResult>(() => {});
    if (step instanceof Error) throw step;
    return step as JudgeResult;
  });
  return { judge, calls: () => calls };
}

/** An OpenAI-compatible answer for whatever nonce the request carries. */
const answerFor = (sent: { body: Record<string, unknown> }) => {
  const user = (sent.body.messages as { content: string }[])[1]?.content ?? '';
  const id = /<<<CONTENT ([0-9a-f]{32})>>>/u.exec(user)?.[1];
  const content = JSON.stringify({
    id,
    violation: false,
    category: 'none',
    severity: 'none',
    target: 'none',
    confidence: 0.9,
    reason: 'fine',
    manipulation: false,
  });
  return { body: { choices: [{ message: { content } }] } };
};

/** One real macrotask; setImmediate is not faked, and crypto.subtle settles on real time. */
const tick = () =>
  new Promise<void>((resolve) =>
    (globalThis as unknown as { setImmediate(callback: () => void): void }).setImmediate(resolve),
  );

/** Yields real macrotasks until `ready` holds, so fake time advances only once timers exist. */
async function until(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 20_000 && !ready(); i++) await tick();
  expect(ready()).toBe(true);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('timeouts and aborts', () => {
  it('gives a timeout Verdict when the provider never answers', async () => {
    const judge = groq({ apiKey: 'k', model: 'm', fetch: hangingFetch });
    const pending = createHybridFilter({ filter, judge, timeoutMs: 1000 }).check('hello there');
    await until(() => vi.getTimerCount() >= 1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await pending).toMatchObject({ action: 'allow', degraded: 'timeout', source: 'rules' });
  });

  it('times out a Judge that ignores its signal', async () => {
    const { judge } = scripted('stubborn', 'hang');
    const pending = createHybridFilter({
      filter,
      judge,
      timeoutMs: 500,
      onJudgeError: 'review',
    }).check('hello there');
    await until(() => vi.getTimerCount() >= 1);
    await vi.advanceTimersByTimeAsync(500);
    expect(await pending).toMatchObject({ action: 'review', degraded: 'timeout' });
  });

  it('rejects with the caller reason when the caller aborts', async () => {
    const controller = new (runtime().AbortController)();
    const { judge } = scripted('slow', 'hang');
    const pending = createHybridFilter({ filter, judge }).check('hello there', {
      signal: controller.signal,
    });
    const reason = new Error('user left');
    controller.abort(reason);
    await expect(pending).rejects.toBe(reason);
  });

  it('rejects at once for a signal that is already aborted', async () => {
    const controller = new (runtime().AbortController)();
    controller.abort(new Error('gone'));
    const { judge, calls } = scripted('j', OK);
    await expect(
      createHybridFilter({ filter, judge }).check('hello', { signal: controller.signal }),
    ).rejects.toThrow('gone');
    expect(calls()).toBe(0);
  });
});

describe('retries and the fallback chain', () => {
  it('retries once after Retry-After when it fits the budget', async () => {
    const { fetch, sent } = fakeFetch(
      { status: 429, headers: { 'retry-after': '1' }, text: 'slow down' },
      answerFor,
    );
    const judge = groq({ apiKey: 'k', model: 'm', fetch });
    const pending = createHybridFilter({ filter, judge, timeoutMs: 3000 }).check('hello there');
    await until(() => vi.getTimerCount() >= 2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await pending).toMatchObject({ action: 'allow', source: 'ai' });
    expect(sent).toHaveLength(2);
  });

  it('moves to the next Judge when Retry-After does not fit the budget', async () => {
    const { fetch, sent } = fakeFetch({ status: 429, headers: { 'retry-after': '30' }, text: '' });
    const second = scripted('second', OK);
    const hybrid = createHybridFilter({
      filter,
      judge: [groq({ apiKey: 'k', model: 'm', fetch }), second.judge],
    });
    expect(await hybrid.check('hello there')).toMatchObject({ source: 'ai', judge: 'second' });
    expect(sent).toHaveLength(1);
  });

  it('does not retry an error the provider cannot fix, such as a bad key', async () => {
    const first = scripted('first', new JudgeError('error', 'HTTP 401'));
    const second = scripted('second', OK);
    const verdict = await createHybridFilter({ filter, judge: [first.judge, second.judge] }).check(
      'hello there',
    );
    expect(verdict.judge).toBe('second');
    expect([first.calls(), second.calls()]).toEqual([1, 1]);
  });

  it('retries a retryable error without Retry-After after a short pause', async () => {
    const { judge, calls } = scripted(
      'flaky',
      new JudgeError('error', '503', { retryable: true }),
      OK,
    );
    const pending = createHybridFilter({ filter, judge }).check('hello there');
    await until(() => vi.getTimerCount() >= 2);
    await vi.advanceTimersByTimeAsync(250);
    expect(await pending).toMatchObject({ source: 'ai', judge: 'flaky' });
    expect(calls()).toBe(2);
  });

  it('reports the last failure when every Judge fails', async () => {
    const hybrid = createHybridFilter({
      filter,
      judge: [
        scripted('a', new JudgeError('error', '401')).judge,
        scripted('b', new JudgeError('invalid-response', 'junk')).judge,
      ],
    });
    expect((await hybrid.check('hello there')).degraded).toBe('invalid-response');
  });
});

describe('circuit breaker', () => {
  it('opens after the failure limit, skips the Judge, and closes after a success', async () => {
    const { judge, calls } = scripted('down', new Error('down'), new Error('down'), OK);
    const hybrid = createHybridFilter({
      filter,
      judge,
      circuitBreaker: { failures: 2, cooldownMs: 1000 },
    });
    expect((await hybrid.check('one')).degraded).toBe('error');
    expect((await hybrid.check('two')).degraded).toBe('error');
    expect((await hybrid.check('three')).degraded).toBe('circuit-open');
    expect(calls()).toBe(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await hybrid.check('four')).toMatchObject({ source: 'ai' });
    expect(calls()).toBe(3);
  });

  it('opens again at once when the trial call after the cooldown fails', async () => {
    const { judge, calls } = scripted('down', new Error('down'));
    const hybrid = createHybridFilter({
      filter,
      judge,
      circuitBreaker: { failures: 1, cooldownMs: 100 },
    });
    await hybrid.check('one');
    await vi.advanceTimersByTimeAsync(100);
    await hybrid.check('two');
    expect((await hybrid.check('three')).degraded).toBe('circuit-open');
    expect(calls()).toBe(2);
  });
});

describe('cache', () => {
  it('answers a repeated text from the cache, ignoring case and spacing', async () => {
    const { judge, calls } = scripted('j', {
      violation: true,
      confidence: 0.9,
      reason: 'rude',
      category: 'insult',
    });
    const hybrid = createHybridFilter({ filter, judge });
    const first = await hybrid.check('You  are a CLOWN');
    const second = await hybrid.check('you are a clown');
    expect(first.cached).toBeUndefined();
    expect(second).toMatchObject({ action: 'block', cached: true, judge: 'j', category: 'insult' });
    expect(calls()).toBe(1);
  });

  it('asks again after the TTL, for another context, and never caches a degraded Verdict', async () => {
    const { judge, calls } = scripted('j', new Error('down'), OK);
    const hybrid = createHybridFilter({ filter, judge, cache: { ttlMs: 1000 } });
    expect((await hybrid.check('hello')).degraded).toBe('error');
    expect((await hybrid.check('hello')).source).toBe('ai');
    expect((await hybrid.check('hello')).cached).toBe(true);
    expect((await hybrid.check('hello', { context: 'chat' })).cached).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await hybrid.check('hello')).cached).toBeUndefined();
    expect(calls()).toBe(4);
  });

  it('applies the current thresholds to a cached answer', async () => {
    const store = new Map<string, CachedJudgement>();
    const cache: VerdictCache = {
      get: (key) => store.get(key),
      set: (key, value) => void store.set(key, value),
    };
    const { judge } = scripted('j', { violation: true, confidence: 0.7, reason: 'rude' });
    await createHybridFilter({ filter, judge, cache }).check('hello');
    const strict = createHybridFilter({ filter, judge, cache, thresholds: { block: 0.6 } });
    expect(await strict.check('hello')).toMatchObject({ action: 'block', cached: true });
  });

  it('keeps only the most recently used entries', async () => {
    const { judge, calls } = scripted('j', OK);
    const hybrid = createHybridFilter({ filter, judge, cache: { max: 2 } });
    for (const text of ['a1', 'b2', 'a1', 'c3', 'a1', 'b2']) await hybrid.check(text);
    // a1 stays hot; b2 is evicted by c3 and asked again.
    expect(calls()).toBe(4);
  });

  it('works without a cache, and survives a store that throws', async () => {
    const none = scripted('j', OK);
    const off = createHybridFilter({ filter, judge: none.judge, cache: false });
    await off.check('hello');
    await off.check('hello');
    expect(none.calls()).toBe(2);
    const broken: VerdictCache = {
      get: () => Promise.reject(new Error('redis down')),
      set: () => {
        throw new Error('redis down');
      },
    };
    const { judge } = scripted('j', OK);
    expect(await createHybridFilter({ filter, judge, cache: broken }).check('hello')).toMatchObject(
      {
        source: 'ai',
      },
    );
  });

  it('shares one Judge call between identical concurrent checks', async () => {
    let release: (result: JudgeResult) => void = () => {};
    let calls = 0;
    const judge: Judge = customJudge('j', () => {
      calls++;
      return new Promise<JudgeResult>((resolve) => {
        release = resolve;
      });
    });
    const hybrid = createHybridFilter({ filter, judge, cache: false });
    const both = Promise.all([hybrid.check('same text'), hybrid.check('same text')]);
    await until(() => calls === 1);
    release(OK);
    expect((await both).map((verdict) => verdict.source)).toEqual(['ai', 'ai']);
    expect(calls).toBe(1);
  });

  it('shares one Judge call between identical concurrent checks with the cache on', async () => {
    // Both checks register before their first await, so neither starts a second run while
    // the cache key is still being hashed.
    const { judge, calls } = scripted('j', OK);
    const hybrid = createHybridFilter({ filter, judge });
    const verdicts = await Promise.all([1, 2, 3].map(() => hybrid.check('same text again')));
    expect(verdicts.map((verdict) => verdict.source)).toEqual(['ai', 'ai', 'ai']);
    expect(calls()).toBe(1);
  });

  it('rejects a custom cache with only one of get and set', () => {
    expect(() =>
      createHybridFilter({
        filter,
        judge: scripted('j', OK).judge,
        cache: { get: () => undefined } as never,
      }),
    ).toThrow(TypeError);
  });

  it.each([
    ['timeoutMs', { timeoutMs: 0 }],
    ['cache.max', { cache: { max: 0 } }],
    ['circuitBreaker.failures', { circuitBreaker: { failures: 1.5 } }],
  ])('rejects a bad %s', (_name, options) => {
    expect(() =>
      createHybridFilter({ filter, judge: scripted('j', OK).judge, ...options }),
    ).toThrow(TypeError);
  });
});
