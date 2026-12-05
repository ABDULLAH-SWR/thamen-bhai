import { JudgeError } from '../errors';
import {
  type AbortSignalLike,
  type FetchLike,
  globalFetch,
  now,
  type ResponseLike,
} from '../runtime';
import type { JudgeResult } from '../types';
import { cut } from '../validate';

/**
 * POSTs `body` as JSON and returns the parsed JSON answer. Failures become JudgeErrors:
 * - 429 → `rate-limited`, retryable, with the provider's Retry-After;
 * - 5xx and network errors → `error`, retryable;
 * - other non-2xx → `error`, not retryable (a wrong key or model will not fix itself);
 * - a body that is not JSON → `invalid-response`.
 * An abort is passed through unchanged, so the caller can tell it from a failure.
 */
export async function postJson(
  fetchImpl: FetchLike | undefined,
  url: string,
  headers: Readonly<Record<string, string>>,
  body: unknown,
  signal: AbortSignalLike,
): Promise<unknown> {
  let response: ResponseLike;
  try {
    response = await (fetchImpl ?? globalFetch)(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new JudgeError('error', `network error: ${messageOf(error)}`, { retryable: true });
  }
  const text = await response.text();
  if (!response.ok) {
    const retryAfterMs = retryAfter(response.headers.get('retry-after'));
    const detail = `HTTP ${response.status}: ${cut(text.replace(/\s+/gu, ' '), 200)}`;
    if (response.status === 429) {
      throw new JudgeError('rate-limited', detail, { retryable: true, retryAfterMs });
    }
    throw new JudgeError('error', detail, { retryable: response.status >= 500, retryAfterMs });
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new JudgeError('invalid-response', 'the provider answered with a body that is not JSON');
  }
}

/** A Retry-After header (seconds or an HTTP date) in milliseconds; undefined if absent. */
export function retryAfter(header: string | null): number | undefined {
  if (header === null || header.trim() === '') return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now());
}

/**
 * The result for a provider that declined to classify the text, which providers do for
 * text they consider abusive. With the default thresholds it goes to review.
 */
export function declined(reason: string): JudgeResult {
  return { violation: true, confidence: 0.5, reason };
}

/** Reads `object.a.b.c` without throwing. */
export function pick(object: unknown, ...path: (string | number)[]): unknown {
  let value = object;
  for (const key of path) {
    if (typeof value !== 'object' || value === null) return undefined;
    value = (value as Record<string | number, unknown>)[key];
  }
  return value;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
