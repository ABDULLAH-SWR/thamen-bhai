/** Why a Judge gave no answer. */
export type JudgeErrorKind = 'timeout' | 'rate-limited' | 'error' | 'invalid-response';

/**
 * A Judge failure the hybrid Filter can act on. Recognized by shape, never with
 * `instanceof`, so ESM and CJS copies of the package mix safely (spec §8).
 */
export class JudgeError extends Error {
  readonly kind: JudgeErrorKind;
  /** Whether trying the same Judge again may succeed (rate limits, server errors). */
  readonly retryable: boolean;
  /** How long the provider asked to wait before retrying, if it said. */
  readonly retryAfterMs?: number;

  constructor(
    kind: JudgeErrorKind,
    message: string,
    options: { retryable?: boolean; retryAfterMs?: number } = {},
  ) {
    super(message);
    this.name = 'JudgeError';
    this.kind = kind;
    this.retryable = options.retryable ?? false;
    if (options.retryAfterMs !== undefined) this.retryAfterMs = options.retryAfterMs;
  }
}

/** Whether `error` is a JudgeError, from this copy of the package or another. */
export function isJudgeError(error: unknown): error is JudgeError {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'JudgeError' &&
    typeof (error as { kind?: unknown }).kind === 'string'
  );
}
