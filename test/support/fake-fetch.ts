import type { AbortSignalLike, FetchInit, FetchLike, ResponseLike } from '../../src/ai/index';

/** One recorded request to a fake fetch, with its body parsed. */
export interface Sent {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  init: FetchInit;
}

/** A canned answer: a JSON-able body (or raw text), a status and headers. */
export interface Reply {
  status?: number;
  body?: unknown;
  text?: string;
  headers?: Record<string, string>;
}

/**
 * A fetch that records each request and answers with the next reply (or calls a function).
 * It honors the abort signal like a real fetch.
 */
export function fakeFetch(...replies: (Reply | ((sent: Sent) => Reply | Promise<Reply>))[]) {
  const sent: Sent[] = [];
  const fetch: FetchLike = (url, init) => {
    const record: Sent = {
      url,
      headers: init.headers,
      body: JSON.parse(init.body) as Record<string, unknown>,
      init,
    };
    sent.push(record);
    const next = replies[Math.min(sent.length - 1, replies.length - 1)];
    if (next === undefined) return Promise.reject(new Error('fakeFetch: no reply'));
    return new Promise<ResponseLike>((resolve, reject) => {
      const signal = init.signal as AbortSignalLike | undefined;
      if (signal?.aborted === true) return reject(signal.reason);
      signal?.addEventListener('abort', () => reject(signal.reason));
      Promise.resolve(typeof next === 'function' ? next(record) : next).then((reply) => {
        const headers = new Map(
          Object.entries(reply.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
        );
        const status = reply.status ?? 200;
        resolve({
          ok: status >= 200 && status < 300,
          status,
          headers: { get: (name: string) => headers.get(name.toLowerCase()) ?? null },
          text: async () => reply.text ?? JSON.stringify(reply.body ?? {}),
        });
      }, reject);
    });
  };
  return { fetch, sent };
}

/** A fetch that never answers, until its signal aborts. */
export const hangingFetch: FetchLike = (_url, init) =>
  new Promise((_resolve, reject) => {
    const signal = init.signal as AbortSignalLike | undefined;
    signal?.addEventListener('abort', () => reject(signal.reason));
  });
