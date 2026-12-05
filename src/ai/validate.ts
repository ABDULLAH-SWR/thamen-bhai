import type { Severity } from '../core/types';
import { JudgeError } from './errors';
import type { JudgeResult, Target, VerdictCategory } from './types';

export const VERDICT_CATEGORIES: readonly VerdictCategory[] = [
  'sexual',
  'slur',
  'insult',
  'religious',
  'bodily',
  'harassment',
  'hate',
  'threat',
];
export const SEVERITIES: readonly Severity[] = ['mild', 'moderate', 'severe'];
export const TARGETS: readonly Target[] = ['person', 'group', 'business', 'none'];

/** The longest `reason` a Verdict carries. */
export const MAX_REASON = 200;

/**
 * Checks a JudgeResult from any Judge, custom ones included, and returns a clean copy.
 * Anything malformed throws a JudgeError of kind `invalid-response`.
 */
export function validateResult(value: unknown): JudgeResult {
  if (!isRecord(value)) invalid('the result is not an object');
  const { violation, confidence, category, severity, target, reason, manipulation } = value;
  if (typeof violation !== 'boolean') invalid('`violation` is not a boolean');
  if (typeof confidence !== 'number' || !(confidence >= 0 && confidence <= 1)) {
    invalid('`confidence` is not a number from 0 to 1');
  }
  if (typeof reason !== 'string') invalid('`reason` is not a string');
  if (category !== undefined && !VERDICT_CATEGORIES.includes(category as VerdictCategory)) {
    invalid('`category` is not a known Category');
  }
  if (severity !== undefined && !SEVERITIES.includes(severity as Severity)) {
    invalid('`severity` is not a known Severity');
  }
  if (target !== undefined && !TARGETS.includes(target as Target)) {
    invalid('`target` is not a known Target');
  }
  if (manipulation !== undefined && typeof manipulation !== 'boolean') {
    invalid('`manipulation` is not a boolean');
  }
  const result: JudgeResult = { violation, confidence, reason: cleanReason(reason) };
  // Category and Severity describe a violation; without one they mean nothing.
  if (violation && category !== undefined) result.category = category as VerdictCategory;
  if (violation && severity !== undefined) result.severity = severity as Severity;
  if (target !== undefined) result.target = target as Target;
  if (manipulation === true) result.manipulation = true;
  return result;
}

/** A Judge's reason without control characters, collapsed and cut to MAX_REASON. */
export function cleanReason(reason: string): string {
  const clean = reason
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  return clean.length <= MAX_REASON ? clean : `${cut(clean, MAX_REASON - 1)}…`;
}

/** The first `length` UTF-16 units of `text`, one fewer if that would split a surrogate pair. */
export function cut(text: string, length: number): string {
  if (text.length <= length) return text;
  const last = text.charCodeAt(length - 1);
  return text.slice(0, last >= 0xd800 && last <= 0xdbff ? length - 1 : length);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(message: string): never {
  throw new JudgeError('invalid-response', `invalid Judge result: ${message}`);
}

/** The fields of an LLM answer (prompt.ts OUTPUT_SCHEMA): all required, no others. */
const OUTPUT_FIELDS = [
  'id',
  'violation',
  'category',
  'severity',
  'target',
  'confidence',
  'reason',
  'manipulation',
] as const;

/**
 * Parses an LLM's answer text into a JudgeResult. The answer must be one JSON object with
 * exactly the schema's fields, and its `id` must be this request's nonce, so a verdict
 * forged inside the user's text cannot pass for the model's. Anything else throws a
 * JudgeError of kind `invalid-response`.
 */
export function parseJudgeOutput(text: string, nonce: string): JudgeResult {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end < start) invalid('the answer holds no JSON object');
  let value: unknown;
  try {
    value = JSON.parse(text.slice(start, end + 1));
  } catch {
    invalid('the answer is not valid JSON');
  }
  if (!isRecord(value)) invalid('the answer is not a JSON object');
  const keys = Object.keys(value);
  const missing = OUTPUT_FIELDS.filter((field) => !keys.includes(field));
  const extra = keys.filter((key) => !(OUTPUT_FIELDS as readonly string[]).includes(key));
  if (missing.length > 0) invalid(`missing ${missing.join(', ')}`);
  if (extra.length > 0) invalid(`unexpected ${extra.join(', ')}`);
  if (value.id !== nonce) invalid("`id` is not this request's nonce");
  const { category, severity, ...rest } = value;
  return validateResult({
    ...rest,
    category: category === 'none' ? undefined : category,
    severity: severity === 'none' ? undefined : severity,
  });
}
