// thamen-bhai/ai: an optional Judge on top of the deterministic Filter (ADR-0006).
// It imports only types from the engine: the Filter is passed in, so no Lexicon is bundled.
export { isJudgeError, JudgeError, type JudgeErrorKind } from './errors';
export { createHybridFilter } from './hybrid';
export { customJudge } from './judges/custom';
export { type GeminiOptions, gemini } from './judges/gemini';
export {
  groq,
  type OpenAICompatibleOptions,
  openAICompatible,
  openai,
  openrouter,
  type PresetOptions,
} from './judges/openai';
export type { AbortSignalLike, FetchInit, FetchLike, ResponseLike } from './runtime';
export type {
  Action,
  CachedJudgement,
  Degraded,
  HybridCheckOptions,
  HybridFilter,
  HybridOptions,
  Judge,
  JudgeRequest,
  JudgeResult,
  Policy,
  Target,
  Verdict,
  VerdictCache,
  VerdictCategory,
} from './types';
