import { JudgeError } from '../errors';
import type { AbortSignalLike, FetchLike } from '../runtime';
import type { Judge, JudgeRequest, JudgeResult } from '../types';
import { parseJudgeOutput } from '../validate';
import { declined, pick, postJson } from './http';

export interface GeminiOptions {
  /** A Gemini API key from Google AI Studio; the free tier needs no card. */
  apiKey: string;
  /** The model name, such as `gemini-3.5-flash-lite`. Required: names change too often to default. */
  model: string;
  /** Default `https://generativelanguage.googleapis.com/v1beta`. */
  baseUrl?: string;
  /** Default 0. */
  temperature?: number;
  /** Extra `generationConfig` fields, such as a thinking budget. */
  generationConfig?: Readonly<Record<string, unknown>>;
  /** A `fetch` to use instead of the global one. */
  fetch?: FetchLike;
}

/**
 * Gemini's own content filters are switched off for the request: the Judge must be able to
 * read abusive text in order to classify it. Its answer is still only a classification.
 */
const SAFETY_OFF = [
  'HARM_CATEGORY_HARASSMENT',
  'HARM_CATEGORY_HATE_SPEECH',
  'HARM_CATEGORY_SEXUALLY_EXPLICIT',
  'HARM_CATEGORY_DANGEROUS_CONTENT',
].map((category) => ({ category, threshold: 'BLOCK_NONE' }));

/** Finish reasons with which Gemini declines to answer. */
const DECLINED = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION']);

/** A Judge for the Gemini API (`generateContent`). */
export function gemini(options: GeminiOptions): Judge {
  const { apiKey, model } = options;
  if (typeof apiKey !== 'string' || apiKey === '') {
    throw new TypeError('gemini: `apiKey` is required');
  }
  if (typeof model !== 'string' || model === '') {
    throw new TypeError('gemini: `model` is required');
  }
  const root = (options.baseUrl ?? 'https://generativelanguage.googleapis.com/v1beta').replace(
    /\/+$/u,
    '',
  );
  const url = `${root}/models/${encodeURIComponent(model)}:generateContent`;

  const judge = async (request: JudgeRequest, signal: AbortSignalLike): Promise<JudgeResult> => {
    const body = {
      systemInstruction: { parts: [{ text: request.messages.system }] },
      contents: [{ role: 'user', parts: [{ text: request.messages.user }] }],
      generationConfig: {
        temperature: options.temperature ?? 0,
        responseMimeType: 'application/json',
        responseSchema: toGeminiSchema(request.schema),
        ...options.generationConfig,
      },
      safetySettings: SAFETY_OFF,
    };
    const answer = await postJson(options.fetch, url, { 'x-goog-api-key': apiKey }, body, signal);
    if (typeof pick(answer, 'promptFeedback', 'blockReason') === 'string') {
      return declined('the provider declined to classify this text');
    }
    const parts = pick(answer, 'candidates', 0, 'content', 'parts');
    const text = Array.isArray(parts)
      ? parts
          .filter((part) => pick(part, 'thought') !== true)
          .map((part) => pick(part, 'text'))
          .filter((part): part is string => typeof part === 'string')
          .join('')
      : '';
    if (text.trim() !== '') return parseJudgeOutput(text, request.nonce);
    const finishReason = pick(answer, 'candidates', 0, 'finishReason');
    if (typeof finishReason === 'string' && DECLINED.has(finishReason)) {
      return declined('the provider declined to classify this text');
    }
    throw new JudgeError('invalid-response', 'the provider answered without text');
  };

  return Object.freeze({ id: `gemini:${model}`, judge });
}

/**
 * Converts the output JSON Schema to Gemini's `responseSchema` dialect (an OpenAPI subset):
 * upper-case types, `propertyOrdering`, and no `additionalProperties`.
 */
export function toGeminiSchema(schema: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (typeof schema.type === 'string') result.type = schema.type.toUpperCase();
  if (Array.isArray(schema.enum)) result.enum = [...schema.enum];
  if (typeof schema.properties === 'object' && schema.properties !== null) {
    const properties: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(schema.properties as Record<string, unknown>)) {
      properties[name] = toGeminiSchema(value as Record<string, unknown>);
    }
    result.properties = properties;
  }
  if (Array.isArray(schema.required)) {
    result.required = [...schema.required];
    result.propertyOrdering = [...schema.required];
  }
  return result;
}
