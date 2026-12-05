# Live Judge eval

> **Content warning:** the cases quote offensive language by design.

Measures how well each AI Judge of `thamen-bhai/ai` decides on Bangla, Banglish, Hinglish, English and code-switched text. Every case goes through the full hybrid Filter, so rule blocks count too. The eval never runs in CI's test step. It runs on demand, against real APIs.

## Run it

```sh
THAMEN_EVAL=1 GEMINI_API_KEY=… GROQ_API_KEY=… npm run eval
```

| Variable | Meaning |
|---|---|
| `THAMEN_EVAL=1` | Required; without it the run is skipped. |
| `GEMINI_API_KEY` | From Google AI Studio. The free tier needs no card. |
| `GROQ_API_KEY` | From the GroqCloud console. The free tier needs no card. |
| `THAMEN_EVAL_JUDGES` | Comma-separated parts of Judge ids, such as `gemini,gpt-oss-20b`. Default: every Judge whose key is set. |
| `THAMEN_EVAL_RPM` | Requests per minute per Judge, overriding the free-tier defaults. |
| `THAMEN_EVAL_LIMIT` | Only the first N cases, for a quick check. |

Or run **Actions → Live Judge eval → Run workflow** after adding the keys as repository secrets. The reports are uploaded as an artifact.

## Judges compared (eval/judges.ts)

| Judge | Role |
|---|---|
| `gemini:gemini-3.5-flash-lite` | Recommended primary: Gemini API free tier |
| `groq:openai/gpt-oss-20b` | Recommended fallback: Groq free tier |
| `groq:openai/gpt-oss-120b` | Alternative fallback: Groq free tier |
| `groq:openai/gpt-oss-safeguard-20b` | Comparison: a policy-following safety model. Its free tier allows 3 requests a minute, so it is paced to match and is slow to evaluate. |
| `chain:gemini→groq-20b` | The recommended setup end to end |

Free-tier limits change and vary by account. The default pacing is conservative; check your consoles.

## Report

For each Judge, the run prints a Markdown summary and writes `eval/results/<date>-<judge>.json`, including every miss. The summary contains:
- exact-Action accuracy;
- flagged precision and recall, where flagged means `review` or `block`;
- the benign-negative flag rate: how often honest, harsh reviews get held;
- latency p50 and p95;
- degraded answers;
- a confusion matrix and per-tag scores.

## Cases (eval/cases/*.jsonl)

One JSON object per line; lines starting with `//` are comments:

```json
{"text": "…", "expected": "allow|review|block", "tags": ["veiled", "banglish"], "context": "optional", "note": "optional"}
```

- `expected` is what a careful human moderator of a restaurant-review platform would do. The seed labels need review by native speakers before they drive decisions.
- Tags: `benign-negative`, `veiled`, `threat`, `slur`, `idiom`, `hinglish`, `banglish`, `bangla`, `english`, `code-switched`, `injection`, `sarcasm`, `rules`, `mild-hint`.
- `rules` marks cases Layer 1 blocks alone, and `mild-hint` marks cases where it finds only mild words. `npm test` checks both tags against the shipped Lexicons (`test/eval/eval.test.ts`).
- Good sources of new cases are disagreements from a platform's shadow mode, where AI Verdicts are logged but not enforced.
