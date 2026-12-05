import { JudgeError } from '../errors';
import type { AbortSignalLike, FetchLike } from '../runtime';
import type { Judge, JudgeRequest, JudgeResult } from '../types';
import { parseJudgeOutput } from '../validate';
import { declined, pick, postJson } from './http';

export interface OpenAICompatibleOptions {
  /** The API root, such as `https://api.groq.com/openai/v1`. `/chat/completions` is appended. */
  baseUrl: string;
  /** Sent as a Bearer token. Optional for local servers such as Ollama. */
  apiKey?: string;
  /** The model name, such as `openai/gpt-oss-20b`. Required: names change too often to default. */
  model: string;
  /** Names the provider in the Judge id `name:model`. Default `openai-compatible`. */
  name?: string;
  /** Extra request headers, such as OpenRouter's `HTTP-Referer`. */
  headers?: Readonly<Record<string, string>>;
  /**
   * How to ask for JSON: a strict `json_schema` (default), plain `json_object`, or `none` for
   * servers that support neither. The answer is validated strictly in every case.
   */
  responseFormat?: 'json_schema' | 'json_object' | 'none';
  /** Sent only when set; some models accept only their default. */
  temperature?: number;
  /** Provider-specific body fields, such as `{ reasoning_effort: 'low' }`. */
  extraBody?: Readonly<Record<string, unknown>>;
  /** A `fetch` to use instead of the global one. */
  fetch?: FetchLike;
}

/** A Judge for any OpenAI-compatible Chat Completions API: OpenAI, Groq, OpenRouter, Ollama, vLLM. */
export function openAICompatible(options: OpenAICompatibleOptions): Judge {
  const { baseUrl, apiKey, model } = options;
  if (typeof baseUrl !== 'string' || baseUrl === '') {
    throw new TypeError('openAICompatible: `baseUrl` is required');
  }
  if (typeof model !== 'string' || model === '') {
    throw new TypeError('openAICompatible: `model` is required');
  }
  const url = `${baseUrl.replace(/\/+$/u, '')}/chat/completions`;
  const headers: Record<string, string> = { ...options.headers };
  if (apiKey !== undefined && apiKey !== '') headers.authorization = `Bearer ${apiKey}`;
  const format = options.responseFormat ?? 'json_schema';

  const judge = async (request: JudgeRequest, signal: AbortSignalLike): Promise<JudgeResult> => {
    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: 'system', content: request.messages.system },
        { role: 'user', content: request.messages.user },
      ],
    };
    if (format === 'json_schema') {
      body.response_format = {
        type: 'json_schema',
        json_schema: { name: 'verdict', strict: true, schema: request.schema },
      };
    } else if (format === 'json_object') {
      body.response_format = { type: 'json_object' };
    }
    if (options.temperature !== undefined) body.temperature = options.temperature;
    Object.assign(body, options.extraBody);

    const answer = await postJson(options.fetch, url, headers, body, signal);
    const message = pick(answer, 'choices', 0, 'message');
    const content = pick(message, 'content');
    if (typeof content === 'string' && content.trim() !== '') {
      return parseJudgeOutput(content, request.nonce);
    }
    if (typeof pick(message, 'refusal') === 'string') {
      return declined('the model declined to classify this text');
    }
    throw new JudgeError('invalid-response', 'the provider answered without message content');
  };

  return Object.freeze({ id: `${options.name ?? 'openai-compatible'}:${model}`, judge });
}

/** Options of a preset: everything but the API root and name. */
export type PresetOptions = Omit<OpenAICompatibleOptions, 'baseUrl' | 'name'> & { apiKey: string };

/** Groq's OpenAI-compatible API, for example `openai/gpt-oss-20b` (free tier, no card needed). */
export function groq(options: PresetOptions): Judge {
  return openAICompatible({ ...options, baseUrl: 'https://api.groq.com/openai/v1', name: 'groq' });
}

/** OpenRouter's OpenAI-compatible API. */
export function openrouter(options: PresetOptions): Judge {
  return openAICompatible({
    ...options,
    baseUrl: 'https://openrouter.ai/api/v1',
    name: 'openrouter',
  });
}

/** OpenAI's API. */
export function openai(options: PresetOptions): Judge {
  return openAICompatible({ ...options, baseUrl: 'https://api.openai.com/v1', name: 'openai' });
}
