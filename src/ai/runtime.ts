/**
 * The Web APIs the AI layer uses, typed structurally. The package compiles against ES2020
 * only, with no DOM or Node types, so its declarations never force them on users. Every API
 * here exists in Node ≥ 20, Bun, Deno, Cloudflare Workers and browsers.
 */

/** The parts of `AbortSignal` the AI layer reads. A runtime's own `AbortSignal` fits. */
export interface AbortSignalLike {
  readonly aborted: boolean;
  readonly reason?: unknown;
  addEventListener(type: 'abort', listener: () => void): void;
  removeEventListener(type: 'abort', listener: () => void): void;
}

/** The parts of a `fetch` Response the adapters read. A runtime's own `Response` fits. */
export interface ResponseLike {
  readonly ok: boolean;
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  text(): Promise<string>;
}

/**
 * What the adapters pass to `fetch`. Every field fits the `RequestInit` of the DOM, Node and
 * Workers types, so a runtime's own `fetch` can be passed as a FetchLike.
 */
export interface FetchInit {
  method: string;
  headers: Record<string, string>;
  body: string;
  /**
   * The runtime's own `AbortSignal` (an AbortSignalLike). Typed `any` because the package
   * cannot name the DOM type, and no narrower type is assignable to every runtime's.
   */
  // biome-ignore lint/suspicious/noExplicitAny: must be assignable to any runtime's AbortSignal.
  signal: any;
}

/** A `fetch` function. A runtime's own `fetch` fits, as do test doubles. */
export type FetchLike = (url: string, init: FetchInit) => Promise<ResponseLike>;

interface AbortControllerLike {
  readonly signal: AbortSignalLike;
  abort(reason?: unknown): void;
}

interface Runtime {
  fetch?: FetchLike;
  AbortController: new () => AbortControllerLike;
  TextEncoder: new () => { encode(text: string): Uint8Array };
  crypto: {
    getRandomValues<T extends Uint8Array>(array: T): T;
    subtle: { digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer> };
  };
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

/**
 * The global object, read on every call so test doubles and fake timers that replace a
 * global after import still apply.
 */
export function runtime(): Runtime {
  return globalThis as unknown as Runtime;
}

/** Calls the runtime's global `fetch` as a method of the global object, as Workers require. */
export function globalFetch(url: string, init: FetchInit): Promise<ResponseLike> {
  const global = runtime();
  if (typeof global.fetch !== 'function') {
    return Promise.reject(new TypeError('thamen-bhai/ai: this runtime has no global fetch'));
  }
  return global.fetch(url, init);
}

/** Milliseconds since the epoch; fake timers replace `Date.now`. */
export function now(): number {
  return Date.now();
}

/** 128 random bits as 32 hex digits. */
export function randomHex(): string {
  const bytes = runtime().crypto.getRandomValues(new Uint8Array(16));
  return hex(bytes);
}

/** SHA-256 of `text` as 64 hex digits. */
export async function sha256(text: string): Promise<string> {
  const { crypto, TextEncoder } = runtime();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return hex(new Uint8Array(digest));
}

function hex(bytes: Uint8Array): string {
  let result = '';
  for (const byte of bytes) result += byte.toString(16).padStart(2, '0');
  return result;
}
