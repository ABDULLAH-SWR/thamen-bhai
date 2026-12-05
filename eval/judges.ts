// The Judges the live eval compares. Free tiers first: the recommended $0 setup, with no
// card, is Gemini Flash-Lite as primary and Groq gpt-oss as fallback.
import type { Judge } from '../src/ai/index';
import { gemini, groq } from '../src/ai/index';

export interface Candidate {
  /** The Judge id, or a chain name. */
  id: string;
  /** Why it is in the eval. */
  role: string;
  /** Environment variables it needs. */
  keys: readonly string[];
  /** Requests per minute to stay under the free tier; override with THAMEN_EVAL_RPM. */
  rpm: number;
  make(env: Readonly<Record<string, string | undefined>>): Judge | readonly Judge[];
}

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
/** gpt-oss reasons before answering; low effort keeps latency fit for a 2.5 s budget. */
const LOW_EFFORT = { reasoning_effort: 'low' } as const;

const geminiJudge = (env: Readonly<Record<string, string | undefined>>) =>
  gemini({ apiKey: env.GEMINI_API_KEY ?? '', model: GEMINI_MODEL });
const groqJudge = (env: Readonly<Record<string, string | undefined>>, model: string) =>
  groq({ apiKey: env.GROQ_API_KEY ?? '', model, extraBody: LOW_EFFORT });

export const CANDIDATES: readonly Candidate[] = [
  {
    id: `gemini:${GEMINI_MODEL}`,
    role: 'recommended primary (Gemini API free tier)',
    keys: ['GEMINI_API_KEY'],
    rpm: 10,
    make: geminiJudge,
  },
  {
    id: 'groq:openai/gpt-oss-20b',
    role: 'recommended fallback (Groq free tier)',
    keys: ['GROQ_API_KEY'],
    rpm: 20,
    make: (env) => groqJudge(env, 'openai/gpt-oss-20b'),
  },
  {
    id: 'groq:openai/gpt-oss-120b',
    role: 'alternative fallback (Groq free tier)',
    keys: ['GROQ_API_KEY'],
    rpm: 20,
    make: (env) => groqJudge(env, 'openai/gpt-oss-120b'),
  },
  {
    id: 'groq:openai/gpt-oss-safeguard-20b',
    role: 'comparison: a policy-following safety model; its free tier allows 3 requests a minute',
    keys: ['GROQ_API_KEY'],
    rpm: 3,
    make: (env) => groqJudge(env, 'openai/gpt-oss-safeguard-20b'),
  },
  {
    id: 'chain:gemini→groq-20b',
    role: 'the recommended setup end to end: Gemini, falling back to Groq gpt-oss-20b',
    keys: ['GEMINI_API_KEY', 'GROQ_API_KEY'],
    rpm: 10,
    make: (env) => [geminiJudge(env), groqJudge(env, 'openai/gpt-oss-20b')],
  },
];

/**
 * The candidates whose keys are set, narrowed by THAMEN_EVAL_JUDGES (comma-separated parts
 * of ids) when given.
 */
export function selectCandidates(env: Readonly<Record<string, string | undefined>>): Candidate[] {
  const wanted = (env.THAMEN_EVAL_JUDGES ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return CANDIDATES.filter(
    (candidate) =>
      candidate.keys.every((key) => (env[key] ?? '') !== '') &&
      (wanted.length === 0 || wanted.some((part) => candidate.id.includes(part))),
  );
}
