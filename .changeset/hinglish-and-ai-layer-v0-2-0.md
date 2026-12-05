---
"thamen-bhai": minor
---

Add Hinglish, catch Bangla clan-curse idioms, and add an optional AI layer, `thamen-bhai/ai`, for intent.

**Behavior change: the default Filter matches more text.** The new `hinglish` Language is on by default in the main entry, so `check`, `find` and `clean` now also catch Romanized Hindi profanity. To switch Hinglish off, pass `languages: ['en', 'bn', 'banglish']`.

- **Hinglish (`thamen-bhai/hinglish`).** A fourth Language with its own Phonetic Folding: `bh→b`, `w→v`, and `gh jh th dh` lose their h, so `bhadwa`, `bhadva` and `badwa` are one word. Hindi inflections are handled: `kamine` and `kaminon` → `kamina`, `chutiyon` → `chutiya`. The Lexicon includes `lund` (`lauda`, `laude`, `lodu`, …), `chut`, `chinal`, `bhadwa`, `kamina`, `jhatu`, `tatti`, `gaand`, `jhaant`, `bakchod`, `maa ki chut`, `bkl`, `mkc`, `tmkc` and `bsdk`.
  - Left out on purpose: `mc` and `bc`, bare `suar`, and `kamini`. Add them with `extraWords` if your platform needs them.
  - Accepted collisions: `Lund` and `summa cum laude`.
  - Words the Banglish Lexicon already holds, such as `chutiya`, keep `lang: 'banglish'`.
- **Type change:** `LangId` now includes `'hinglish'`, and overlap resolution ranks `en`, `banglish`, `hinglish`, then `bn`. Code with an exhaustive `switch` on `match.lang` needs a new case.
- **Anchored idioms:** `gusti mari` / `গুষ্টি মারি` and their variants (`gusti kilai`, `choddo gusti chudi`, `চৌদ্দ গুষ্টি মারি`, …) are severe insults. `mosha mari` and `ma mara gese` stay clean.
- **Bangla:** `গুয়ের` and `গুয়ে` now match `গু`.
- **Banglish:** English `randy` no longer matches `rendi`.
- **AI layer (`thamen-bhai/ai`), optional.** `createHybridFilter` runs your Filter, then asks a Judge about what the rules did not block. It returns a Verdict: `allow`, `review` or `block`, with confidence, category, reason and source.
  - Moderate and severe rule Matches always block, without an AI call. Mild Matches go to the Judge as hints.
  - Judges: `gemini`, `openAICompatible` (with `groq`, `openrouter` and `openai` presets), and `customJudge`. They use `fetch`, add no dependencies, and run on Node, Bun, Deno and Workers.
  - Resilience: one timeout budget, retries that respect `Retry-After`, fallback chains, a circuit breaker, a cache, and deduplication of identical concurrent checks.
  - Prompt-injection resistance: nonce-framed user text, and strict JSON validation of the Judge's answer.
  - When no Judge answers, the Verdict defaults to `allow`, marked `degraded` (`onJudgeError`).
  - A $0 setup: Gemini `gemini-3.5-flash-lite` on its free tier, with Groq `openai/gpt-oss-20b` as fallback.
  - Apps that do not import `thamen-bhai/ai` bundle none of it.
