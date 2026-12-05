# An optional AI Judge that can only escalate, called through fetch, failing open

Static matching cannot read intent: veiled abuse, sarcasm, new slang, and idioms that are not anchored (ADR-0005). `thamen-bhai/ai` adds a second layer. `createHybridFilter` runs the deterministic Filter first. When the Filter finds nothing that blocks, it asks a **Judge**: an LLM called through the runtime's `fetch`, or the developer's own function. The Judge's answer becomes a **Verdict** with an **Action**: `allow`, `block` or `review`.

## Decisions

- **Rules first, and rules win.** A moderate or severe Match blocks without a Judge call. No Judge answer can undo it. So a prompt injection can at worst make the Judge allow text the Filter already found clean. That is the same outcome as having no AI layer. Mild Matches (`shala`, `gu`) go to the Judge as hints, because whether they are banter, food criticism or abuse depends on context.
- **No runtime dependencies, no bundled model.** Adapters use `fetch`: OpenAI-compatible APIs (OpenAI, Groq, OpenRouter, Ollama, vLLM) and Gemini. A local ONNX model was rejected:
  - the runtime is a native dependency;
  - a multilingual encoder does not fit Workers or small serverless memory;
  - available classifiers are not trained on romanized Banglish or Hinglish.

  A self-hosted model can still be plugged in with `customJudge`.
- **No default model.** Model names change faster than releases, so `model` is required, and the README recommends a model from the eval.
- **Fail open by default.** When no Judge answers (timeout, rate limit, outage, malformed answer, open circuit), the Verdict uses `onJudgeError`, which defaults to `allow`. It is marked `degraded`. Layer 1 has already passed the text, and failing closed would turn a provider outage into an outage of the app. Platforms that prefer review queues set `onJudgeError: 'review'`.
- **Injection resistance by construction:**
  - user text never enters the system message;
  - it is framed by per-request random nonce lines, and the answer must repeat the nonce;
  - answers must match a strict JSON schema, and anything else is `invalid-response`;
  - `context` and `policy` are developer-written and never taken from users.
- **Separate subpath, types only from the engine.** The Filter is passed in, so `thamen-bhai/ai` bundles no Lexicon, and `thamen-bhai` and `thamen-bhai/core` never import the AI layer. Users who never import it pay nothing (ADR-0003).

## Consequences

- `check` on a hybrid Filter is async. The deterministic `check`, `find` and `clean` stay sync and offline.
- The AI layer widens the scope beyond profanity and slurs: its Verdicts can name `harassment`, `hate` and `threat`. The Lexicon Categories are unchanged.
- Verdict quality depends on the model. The eval harness (`eval/`) measures each Judge on Bangla, Banglish and Hinglish cases before a recommendation changes.
