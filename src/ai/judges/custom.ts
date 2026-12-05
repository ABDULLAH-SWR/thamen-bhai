import type { AbortSignalLike } from '../runtime';
import type { Judge, JudgeRequest, JudgeResult } from '../types';

/**
 * A Judge from your own function: a self-hosted model, a rules service, or a test double.
 * Its results are validated like an LLM's; throw a `JudgeError` to report a failure kind.
 */
export function customJudge(
  id: string,
  judge: (request: JudgeRequest, signal: AbortSignalLike) => JudgeResult | Promise<JudgeResult>,
): Judge {
  if (typeof id !== 'string' || id === '') {
    throw new TypeError('customJudge: `id` must be a non-empty string');
  }
  if (typeof judge !== 'function') {
    throw new TypeError('customJudge: `judge` must be a function');
  }
  return Object.freeze({
    id,
    judge: async (request: JudgeRequest, signal: AbortSignalLike) => judge(request, signal),
  });
}
