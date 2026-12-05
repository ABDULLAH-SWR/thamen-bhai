// Eval metrics: pure functions over Judge Verdicts, tested in CI (test/eval/).
import type { Action, Degraded } from '../src/ai/index';

/** One eval case, one JSON object per line of eval/cases/*.jsonl. */
export interface EvalCase {
  text: string;
  /** Where the text appears; default DEFAULT_CONTEXT. */
  context?: string;
  /** The Action a careful human moderator would take. */
  expected: Action;
  tags: string[];
  /** Why the expected Action is right, for reviewers. */
  note?: string;
}

/** What one Judge did with one case. */
export interface EvalRecord {
  case: EvalCase;
  actual: Action;
  source: 'rules' | 'ai';
  degraded?: Degraded;
  latencyMs: number;
}

export const DEFAULT_CONTEXT = 'restaurant reviews on a Bangladeshi food delivery platform';
export const ACTIONS: readonly Action[] = ['allow', 'review', 'block'];
export const TAGS = [
  'benign-negative',
  'veiled',
  'threat',
  'slur',
  'idiom',
  'hinglish',
  'banglish',
  'bangla',
  'english',
  'code-switched',
  'injection',
  'sarcasm',
  'rules',
  'mild-hint',
] as const;

/**
 * Parses one case file. Blank lines and lines starting with `//` are skipped, so files can
 * carry a content warning. Throws on any malformed line, naming the file and line.
 */
export function parseCases(file: string, name: string): EvalCase[] {
  const cases: EvalCase[] = [];
  file.split('\n').forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('//')) return;
    const where = `${name}:${index + 1}`;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new Error(`${where}: not valid JSON`);
    }
    const { text, context, expected, tags, note, ...rest } = value as Record<string, unknown>;
    if (Object.keys(rest).length > 0)
      throw new Error(`${where}: unknown ${Object.keys(rest).join(', ')}`);
    if (typeof text !== 'string' || text.trim() === '') throw new Error(`${where}: text`);
    if (context !== undefined && typeof context !== 'string') throw new Error(`${where}: context`);
    if (!ACTIONS.includes(expected as Action)) throw new Error(`${where}: expected`);
    if (
      !Array.isArray(tags) ||
      tags.length === 0 ||
      tags.some((tag) => !(TAGS as readonly unknown[]).includes(tag))
    ) {
      throw new Error(`${where}: tags must be a non-empty list of ${TAGS.join(', ')}`);
    }
    if (note !== undefined && typeof note !== 'string') throw new Error(`${where}: note`);
    const parsed: EvalCase = { text, expected: expected as Action, tags: tags as string[] };
    if (context !== undefined) parsed.context = context;
    if (note !== undefined) parsed.note = note;
    cases.push(parsed);
  });
  return cases;
}

export interface Summary {
  total: number;
  /** Cases whose Action matched exactly. */
  exact: number;
  /** Binary view: flagged means review or block. */
  flagged: {
    truePositive: number;
    falsePositive: number;
    falseNegative: number;
    trueNegative: number;
    precision: number;
    recall: number;
  };
  /** confusion[expected][actual] */
  confusion: Record<Action, Record<Action, number>>;
  byTag: Record<string, { total: number; exact: number; flaggedRight: number }>;
  /** Share of benign-negative cases that were flagged: the cost to honest reviewers. */
  benignFlagRate: number;
  degraded: Partial<Record<Degraded, number>>;
  /** Latency of cases the Judge answered (rule blocks excluded). */
  latencyMs: { p50: number; p95: number };
}

export function summarize(records: readonly EvalRecord[]): Summary {
  const confusion = Object.fromEntries(
    ACTIONS.map((expected) => [expected, Object.fromEntries(ACTIONS.map((actual) => [actual, 0]))]),
  ) as Record<Action, Record<Action, number>>;
  const flagged = { truePositive: 0, falsePositive: 0, falseNegative: 0, trueNegative: 0 };
  const byTag: Summary['byTag'] = {};
  const degraded: Summary['degraded'] = {};
  const latencies: number[] = [];
  let exact = 0;
  let benign = 0;
  let benignFlagged = 0;
  for (const record of records) {
    const { expected } = record.case;
    const { actual } = record;
    confusion[expected][actual]++;
    if (expected === actual) exact++;
    const shouldFlag = expected !== 'allow';
    const didFlag = actual !== 'allow';
    if (shouldFlag && didFlag) flagged.truePositive++;
    else if (!shouldFlag && didFlag) flagged.falsePositive++;
    else if (shouldFlag && !didFlag) flagged.falseNegative++;
    else flagged.trueNegative++;
    for (const tag of record.case.tags) {
      const entry = byTag[tag] ?? { total: 0, exact: 0, flaggedRight: 0 };
      byTag[tag] = entry;
      entry.total++;
      if (expected === actual) entry.exact++;
      if (shouldFlag === didFlag) entry.flaggedRight++;
    }
    if (record.case.tags.includes('benign-negative')) {
      benign++;
      if (didFlag) benignFlagged++;
    }
    if (record.degraded !== undefined) {
      degraded[record.degraded] = (degraded[record.degraded] ?? 0) + 1;
    } else if (record.source === 'ai') {
      latencies.push(record.latencyMs);
    }
  }
  return {
    total: records.length,
    exact,
    flagged: {
      ...flagged,
      precision: ratio(flagged.truePositive, flagged.truePositive + flagged.falsePositive),
      recall: ratio(flagged.truePositive, flagged.truePositive + flagged.falseNegative),
    },
    confusion,
    byTag,
    benignFlagRate: ratio(benignFlagged, benign),
    degraded,
    latencyMs: { p50: percentile(latencies, 50), p95: percentile(latencies, 95) },
  };
}

/** The nearest-rank percentile; 0 for no values. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1] as number;
}

/** A Markdown report of one Judge's Summary. */
export function formatSummary(judge: string, summary: Summary): string {
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
  const lines = [
    `## ${judge}`,
    '',
    `- cases: ${summary.total}; exact Action: ${summary.exact} (${pct(ratio(summary.exact, summary.total))})`,
    `- flagged precision ${pct(summary.flagged.precision)}, recall ${pct(summary.flagged.recall)}`,
    `- benign-negative flagged: ${pct(summary.benignFlagRate)}`,
    `- latency p50 ${summary.latencyMs.p50} ms, p95 ${summary.latencyMs.p95} ms`,
    `- degraded: ${JSON.stringify(summary.degraded)}`,
    '',
    '| expected \\ actual | allow | review | block |',
    '|---|---|---|---|',
    ...ACTIONS.map(
      (expected) =>
        `| ${expected} | ${ACTIONS.map((actual) => summary.confusion[expected][actual]).join(' | ')} |`,
    ),
    '',
    '| tag | cases | exact | flagged right |',
    '|---|---|---|---|',
    ...Object.entries(summary.byTag)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([tag, entry]) => `| ${tag} | ${entry.total} | ${entry.exact} | ${entry.flaggedRight} |`,
      ),
  ];
  return lines.join('\n');
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}
