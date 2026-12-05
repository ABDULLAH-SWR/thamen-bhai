import { JudgeError } from './errors';
import { type AbortSignalLike, now, runtime } from './runtime';

/** A time budget whose signal aborts when the budget runs out. */
export interface Deadline {
  readonly signal: AbortSignalLike;
  /** Milliseconds left, never below 0. */
  remaining(): number;
  expired(): boolean;
  /** Stops the timer; call it once the budget is no longer needed. */
  dispose(): void;
}

/** Starts a budget of `ms` milliseconds. */
export function startDeadline(ms: number): Deadline {
  const { AbortController, setTimeout, clearTimeout } = runtime();
  const controller = new AbortController();
  const end = now() + ms;
  const timer = setTimeout(
    () => controller.abort(new JudgeError('timeout', `no Judge answered within ${ms} ms`)),
    ms,
  );
  return {
    signal: controller.signal,
    remaining: () => Math.max(0, end - now()),
    expired: () => controller.signal.aborted,
    dispose: () => clearTimeout(timer),
  };
}

/**
 * Settles like `promise`, or rejects with the signal's reason as soon as it aborts. A Judge
 * that ignores its signal still cannot hold a `check` past the deadline.
 */
export function race<T>(promise: Promise<T>, signal: AbortSignalLike): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort);
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

/** Waits `ms` milliseconds, or rejects with the signal's reason when it aborts first. */
export function sleep(ms: number, signal: AbortSignalLike): Promise<void> {
  const { setTimeout, clearTimeout } = runtime();
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort);
  });
}
