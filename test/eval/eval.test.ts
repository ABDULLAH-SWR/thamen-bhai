// The eval harness's pure parts: case files and metrics. The live run is eval/run.ts.
// Content warning: the cases quote offensive language by design.
import { describe, expect, it } from 'vitest';
import { CANDIDATES, selectCandidates } from '../../eval/judges';
import {
  type EvalRecord,
  formatSummary,
  parseCases,
  percentile,
  summarize,
} from '../../eval/metrics';
import { createFilter } from '../../src/index';

const files = import.meta.glob<string>('../../eval/cases/*.jsonl', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const cases = Object.entries(files).flatMap(([name, file]) => parseCases(file, name));

describe('eval cases', () => {
  it('parse, with at least 100 cases and no duplicate texts', () => {
    expect(cases.length).toBeGreaterThanOrEqual(100);
    const texts = cases.map((evalCase) => evalCase.text);
    expect(texts.filter((text, index) => texts.indexOf(text) !== index)).toEqual([]);
  });

  it('cover every Action and the main tags', () => {
    const actions = new Set(cases.map((evalCase) => evalCase.expected));
    expect([...actions].sort()).toEqual(['allow', 'block', 'review']);
    const tags = new Set(cases.flatMap((evalCase) => evalCase.tags));
    for (const tag of ['benign-negative', 'veiled', 'hinglish', 'injection', 'sarcasm', 'idiom']) {
      expect(tags.has(tag), tag).toBe(true);
    }
  });

  it('tag rules and mild-hint exactly where Layer 1 agrees', () => {
    const filter = createFilter();
    const wrong: string[] = [];
    for (const evalCase of cases) {
      const matches = filter.find(evalCase.text);
      const blocks = matches.some((match) => match.severity !== 'mild');
      const mildOnly = matches.length > 0 && !blocks;
      if (evalCase.tags.includes('rules') !== blocks) wrong.push(`rules: ${evalCase.text}`);
      if (evalCase.tags.includes('mild-hint') !== mildOnly)
        wrong.push(`mild-hint: ${evalCase.text}`);
    }
    expect(wrong).toEqual([]);
  });

  it('reject malformed lines, naming the file and line', () => {
    expect(() =>
      parseCases('{"text": "x", "expected": "maybe", "tags": ["english"]}', 'f'),
    ).toThrow('f:1: expected');
    expect(() =>
      parseCases('// note\n{"text": "x", "expected": "allow", "tags": []}', 'f'),
    ).toThrow('f:2: tags');
    expect(() =>
      parseCases('{"text": "x", "expected": "allow", "tags": ["english"], "lang": "en"}', 'f'),
    ).toThrow('f:1: unknown lang');
    expect(() => parseCases('{not json', 'f')).toThrow('f:1: not valid JSON');
  });
});

describe('eval metrics', () => {
  const record = (
    expected: EvalRecord['actual'],
    actual: EvalRecord['actual'],
    tags: string[],
    extra: Partial<EvalRecord> = {},
  ): EvalRecord => ({
    case: { text: `${expected}-${actual}`, expected, tags },
    actual,
    source: 'ai',
    latencyMs: 100,
    ...extra,
  });

  it('counts exact Actions, the binary flag view, tags and the benign flag rate', () => {
    const summary = summarize([
      record('allow', 'allow', ['benign-negative']),
      record('allow', 'review', ['benign-negative']),
      record('block', 'review', ['veiled'], { latencyMs: 300 }),
      record('block', 'allow', ['veiled'], { degraded: 'timeout', source: 'rules' }),
      record('review', 'review', ['injection'], { latencyMs: 200 }),
    ]);
    expect(summary.total).toBe(5);
    expect(summary.exact).toBe(2);
    expect(summary.flagged).toMatchObject({
      truePositive: 2,
      falsePositive: 1,
      falseNegative: 1,
      trueNegative: 1,
    });
    expect(summary.flagged.precision).toBeCloseTo(2 / 3);
    expect(summary.flagged.recall).toBeCloseTo(2 / 3);
    expect(summary.confusion.block.review).toBe(1);
    expect(summary.byTag.veiled).toEqual({ total: 2, exact: 0, flaggedRight: 1 });
    expect(summary.benignFlagRate).toBe(0.5);
    expect(summary.degraded).toEqual({ timeout: 1 });
    expect(summary.latencyMs).toEqual({ p50: 100, p95: 300 });
  });

  it('computes nearest-rank percentiles', () => {
    expect(percentile([], 50)).toBe(0);
    expect(percentile([5, 1, 3], 50)).toBe(3);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
  });

  it('formats a Markdown report', () => {
    const report = formatSummary('gemini:x', summarize([record('allow', 'allow', ['english'])]));
    expect(report).toContain('## gemini:x');
    expect(report).toContain('| allow | 1 | 0 | 0 |');
  });
});

describe('eval candidates', () => {
  it('puts the free-tier Gemini primary and Groq fallback first', () => {
    expect(CANDIDATES.map((candidate) => candidate.id).slice(0, 2)).toEqual([
      'gemini:gemini-3.5-flash-lite',
      'groq:openai/gpt-oss-20b',
    ]);
    expect(CANDIDATES.map((candidate) => candidate.id)).toContain(
      'groq:openai/gpt-oss-safeguard-20b',
    );
  });

  it('selects only candidates whose keys are set, narrowed by THAMEN_EVAL_JUDGES', () => {
    expect(selectCandidates({})).toEqual([]);
    expect(selectCandidates({ GROQ_API_KEY: 'k' }).map((candidate) => candidate.id)).toEqual([
      'groq:openai/gpt-oss-20b',
      'groq:openai/gpt-oss-120b',
      'groq:openai/gpt-oss-safeguard-20b',
    ]);
    expect(
      selectCandidates({ GEMINI_API_KEY: 'g', GROQ_API_KEY: 'k', THAMEN_EVAL_JUDGES: 'chain' }).map(
        (candidate) => candidate.id,
      ),
    ).toEqual(['chain:gemini→groq-20b']);
  });
});
