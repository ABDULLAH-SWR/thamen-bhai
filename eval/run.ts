// Live eval (optional, never in CI's test run): sends every case in eval/cases/ through each
// configured Judge and reports accuracy, flagged precision and recall, the benign-negative
// flag rate, latency and degraded answers. Run with:
//   THAMEN_EVAL=1 GEMINI_API_KEY=… GROQ_API_KEY=… npm run eval
// Optional: THAMEN_EVAL_JUDGES=gemini,gpt-oss-20b  THAMEN_EVAL_RPM=5  THAMEN_EVAL_LIMIT=20
// Content warning: the cases and the report quote offensive language by design.
import { describe, expect, it } from 'vitest';
import { createHybridFilter } from '../src/ai/index';
import { createFilter } from '../src/index';
import { selectCandidates } from './judges';
import {
  DEFAULT_CONTEXT,
  type EvalCase,
  type EvalRecord,
  formatSummary,
  parseCases,
  summarize,
} from './metrics';

interface NodeGlobals {
  process?: { env: Record<string, string | undefined> };
  console: { log(message: string): void };
  setTimeout(callback: () => void, ms: number): unknown;
}
const globals = globalThis as unknown as NodeGlobals;
const env = globals.process?.env ?? {};

const files = import.meta.glob<string>('./cases/*.jsonl', {
  eager: true,
  query: '?raw',
  import: 'default',
});

function loadCases(): EvalCase[] {
  const cases = Object.entries(files).flatMap(([name, file]) => parseCases(file, name));
  const limit = Number(env.THAMEN_EVAL_LIMIT ?? '');
  return Number.isInteger(limit) && limit > 0 ? cases.slice(0, limit) : cases;
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    globals.setTimeout(resolve, ms);
  });

/** Writes the report next to the cases; Node's fs is loaded by name, so no Node types are needed. */
async function writeReport(judge: string, report: unknown): Promise<string> {
  const fsName = 'node:fs/promises';
  const fs = (await import(/* @vite-ignore */ fsName)) as {
    mkdir(path: string, options: { recursive: true }): Promise<unknown>;
    writeFile(path: string, data: string): Promise<void>;
  };
  const date = new Date().toISOString().slice(0, 10);
  const path = `eval/results/${date}-${judge.replace(/[^\w.-]+/gu, '_')}.json`;
  await fs.mkdir('eval/results', { recursive: true });
  await fs.writeFile(path, `${JSON.stringify(report, null, 2)}\n`);
  return path;
}

describe.skipIf(env.THAMEN_EVAL !== '1')('live eval', () => {
  it('runs every case through each configured Judge', async () => {
    const candidates = selectCandidates(env);
    expect(
      candidates.length,
      'THAMEN_EVAL=1 needs GEMINI_API_KEY and/or GROQ_API_KEY (and a THAMEN_EVAL_JUDGES that matches)',
    ).toBeGreaterThan(0);
    const cases = loadCases();
    const filter = createFilter();
    for (const candidate of candidates) {
      const rpm = Number(env.THAMEN_EVAL_RPM ?? '') || candidate.rpm;
      const spacing = Math.ceil(60_000 / rpm);
      const hybrid = createHybridFilter({
        filter,
        judge: candidate.make(env),
        cache: false,
        // Generous, so slow free tiers are measured rather than cut off; p95 shows the cost.
        timeoutMs: 20_000,
        onJudgeError: 'allow',
        circuitBreaker: { failures: 1_000_000 },
      });
      const records: EvalRecord[] = [];
      let lastCall = 0;
      for (const evalCase of cases) {
        const wait = lastCall + spacing - Date.now();
        if (wait > 0) await sleep(wait);
        const started = Date.now();
        const verdict = await hybrid.check(evalCase.text, {
          context: evalCase.context ?? DEFAULT_CONTEXT,
        });
        // A rule block never reaches the Judge, so it does not count against the rate limit.
        if (verdict.source === 'ai' || verdict.degraded !== undefined) lastCall = started;
        const record: EvalRecord = {
          case: evalCase,
          actual: verdict.action,
          source: verdict.source,
          latencyMs: Date.now() - started,
        };
        if (verdict.degraded !== undefined) record.degraded = verdict.degraded;
        records.push(record);
      }
      const summary = summarize(records);
      const misses = records.filter((record) => record.actual !== record.case.expected);
      const path = await writeReport(candidate.id, {
        judge: candidate.id,
        role: candidate.role,
        date: new Date().toISOString(),
        summary,
        misses,
      });
      globals.console.log(
        `${formatSummary(`${candidate.id} (${candidate.role})`, summary)}\n\nreport: ${path}\n`,
      );
    }
  });
});
