<a id="readme-top"></a>

<div align="center">

# thamen-bhai

**Profanity and slur filter for Bangla, Banglish, Hinglish and English, including text that mixes them, with an optional AI layer for intent.**

English | [বাংলা](README.bn.md)

[![npm version](https://img.shields.io/npm/v/thamen-bhai.svg)](https://www.npmjs.com/package/thamen-bhai)
[![CI](https://github.com/ABDULLAH-SWR/thamen-bhai/actions/workflows/ci.yml/badge.svg)](https://github.com/ABDULLAH-SWR/thamen-bhai/actions/workflows/ci.yml)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![TypeScript](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](https://www.typescriptlang.org/)
[![MIT license](https://img.shields.io/npm/l/thamen-bhai.svg)](LICENSE)

[Quick Start](#quick-start) · [Wire Into Your App](#wiring-it-into-your-project) · [AI Layer](#ai-layer-thamen-bhaiai) · [Report False Positive](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=false_positive.yml) · [Request Word](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=lexicon_request.yml)

</div>

> **Content warning:** this README, the Lexicons under `src/lexicon/`, the test fixtures and the eval cases contain profanity and slurs in Bangla, Banglish, Hinglish and English. They are there so the library can find them.

thamen-bhai ("stop it, brother") finds profanity and slurs in chat messages, comments, reviews and usernames. It reports each Match with its position, Severity and Category, and it can mask them. This deterministic layer is synchronous, offline and dependency-free.

An optional second layer, [`thamen-bhai/ai`](#ai-layer-thamen-bhaiai), asks an LLM about what static rules cannot read: veiled abuse, sarcasm, new slang. It decides `allow`, `review` or `block`.

<details>
<summary><strong>Table of Contents</strong></summary>

- [Quick start](#quick-start)
- [Architecture at a glance](#architecture-at-a-glance)
- [Why thamen-bhai?](#why-thamen-bhai)
- [API](#api): [`createFilter`](#createfilteroptions), [`Match`](#match)
- [Subpath imports](#subpath-imports)
- [Languages](#languages): [Severity](#severity), [Category](#category)
- [Masking](#masking)
- [AI layer (`thamen-bhai/ai`)](#ai-layer-thamen-bhaiai): [$0 setup](#0-setup-in-three-steps), [How a Verdict is made](#how-a-verdict-is-made), [Options](#options), [Judges](#judges)
- [Wiring it into your project](#wiring-it-into-your-project): [Singleton](#1-shared-singleton-libmoderationts), [Express](#2-express--nodejs-api-route), [Next.js](#3-nextjs-client--server-split), [Workers](#4-edge--cloudflare-workers-with-a-kv-cache)
- [Eval and performance](#eval-and-performance)
- [Runtimes](#runtimes)
- [Input size and errors](#input-size-and-errors)
- [Contributing](#contributing)
- [License](#license)

</details>

## Quick start

```sh
npm install thamen-bhai
```

```ts
import { check, find, clean, createFilter } from 'thamen-bhai';

// English, with common evasions
check('what the f*ck');                        // true
check('Global herbal balcony in Scunthorpe');  // false

// Banglish: spelling variants and suffixes
check('oi kuttar baccha');                     // true
check('kal maggi kheye kuti kuti kore kagoj ketechi');  // false

// Bangla, including anchored idioms
clean('ওই কুত্তির বাচ্চা');                       // 'ওই *** বাচ্চা'
check('কুটির শিল্প');                            // false
check('tor gushti mari');                      // true: an idiom, not two harmless words
check('mosha mari');                           // false

// Hinglish (Romanized Hindi)
clean('abe lodu, kamine log');                 // 'abe ****, ****** log'
check('what a blunder, China trip');           // false

// Code-switched: one sentence, three Languages
find('ভাই tui ekta বোকাচোদা, what the fuck');
// [
//   { start: 13, end: 21, text: 'বোকাচোদা', root: 'বোকাচোদা', lang: 'bn', severity: 'severe', category: 'insult' },
//   { start: 32, end: 36, text: 'fuck', root: 'fuck', lang: 'en', severity: 'severe', category: 'sexual' }
// ]

// Your own Filter: build once, reuse
const filter = createFilter({
  minSeverity: 'moderate',
  extraWords: { banglish: [{ root: 'gadha', severity: 'moderate', category: 'insult' }] },
});
filter.check('oi shala');          // false: 'shala' is mild
filter.check('tui ekta gadhaa');   // true: your Entry, with Banglish folding
filter.clean('tor baler kotha');   // 'tor ***** kotha'
```

### Architecture at a glance

```text
Input text ─▶ Layer 1: Filter (sync, offline, 0 deps)
                ├─ moderate/severe Match? ─▶ block                    (source: 'rules', no AI call)
                └─ clean or mild only?    ─▶ Layer 2: Judge (optional AI)
                                                └─▶ allow | review | block
                                                    no answer? ─▶ onJudgeError (default allow: fail-open)
```

Layer 1 alone gives you Matches, and you decide what to do with them. Add Layer 2 when you want a Verdict about intent.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Why thamen-bhai?

- **Built for how Bangla is really typed.** Banglish has no fixed spelling, so Phonetic Folding makes `shala`, `sala` and `shaala` one word. Bangla Folding makes `মাগি` and `মাগী` one word. Bangla and Banglish suffixes are stripped, so `magi` also catches `magigula` and `মাগি` catches `মাগির`.
- **Hinglish too.** Bangladeshi users often swear in Romanized Hindi. The `hinglish` Language has its own folding (`bhadwa` = `bhadva` = `badwa`) and Hindi inflections (`kamine`, `chutiyon`), and it is on by default.
- **Catches common evasions:** `f*ck`, `sh1t`, `fuuuck`, `b.a.l.e.r`, `মা গি`, `খ.া.ন.কি`, accents and Zalgo marks (`fück`, `f̸u̸c̸k̸`), Cyrillic look-alike letters and zero-width characters.
- **False-positive guardrails.** Short Roots match whole words only, so `bal` never fires inside `global`, `Iqbal` or `balcony`. A False-positive Suite of districts, names, food and everyday words in both scripts runs in CI, with traps such as `maggi`, `kuti kuti`, `kutir shilpo` and `নেড়ে`. New Embedded Entries need a reviewer's approval.
- **Explainable.** `find(text, { explain: true })` shows which normalized Candidate matched and which Transformations produced it.
- **Zero runtime dependencies.** ESM and CJS, TypeScript types included, `sideEffects: false`, published with npm provenance.
- **Tree-shakeable subpaths.** Import only the Languages you need, and your bundler drops the rest.
- **Runs everywhere.** Node ≥ 20, Bun, Deno, Cloudflare Workers, Vercel Edge and modern browsers. It does not need `Intl.Segmenter`.
- **Linear time, no input cap.** Matching time grows linearly with input length.
- **Optional AI layer for intent.** `thamen-bhai/ai` adds an LLM Judge through plain `fetch`, with no dependencies. It can run on free tiers. Rule blocks always win, so the AI can only make a decision stricter.

The deterministic layer covers profanity and slurs only. The AI layer can also flag harassment, hate and threats. Contact details, spam links and sentiment are out of scope.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## API

| Function | Returns |
|---|---|
| `check(text)` | `true` if the text has at least one Match |
| `find(text, { explain? })` | `Match[]`, sorted by `start`, never overlapping |
| `clean(text, { mask?, keepFirst?, replacer? })` | The text with every Match masked |
| `createFilter(options?)` | An immutable `Filter` with its own `check`, `find` and `clean` |

The top-level `check`, `find` and `clean` share one default Filter with all four Languages on. It is built on the first call and then reused, so importing the package stays cheap on cold starts.

### `createFilter(options)`

All Lexicon preprocessing happens in `createFilter`. Build each Filter once and reuse it.

```ts
const filter = createFilter({
  languages: ['en', 'bn'],           // default: all four
  minSeverity: 'moderate',           // drop mild Entries
  categories: ['slur', 'religious'], // default: all five
  exclude: ['damn'],                 // remove built-in Roots your platform accepts
  extraWords: { en: [{ root: 'frick', severity: 'mild', category: 'insult' }] },
  extraAllow: ['magi'],              // words that cancel every Match inside them
});

filter.check(text);
filter.find(text, { explain: true });
filter.clean(text, { mask: '#', keepFirst: true });
```

| Option | Default | Meaning |
|---|---|---|
| `languages` | `['en', 'bn', 'banglish', 'hinglish']` | Languages to check. Subpath API: Language modules instead of strings. |
| `minSeverity` | `'mild'` | Keep Entries at or above this Severity. |
| `categories` | all five | Keep only these Categories. |
| `exclude` | `[]` | Built-in Roots to remove. |
| `extraWords` | `{}` | Your own Entries per Language: `{ root, severity, category, variants?, embedded?, suffixes? }`. They get the same folding and suffix rules as built-in Entries. |
| `extraAllow` | `[]` | Words that cancel every Match inside them. |

### `Match`

```ts
interface Match {
  start: number;      // UTF-16 index into your original text
  end: number;        // exclusive: text.slice(start, end) === match.text
  text: string;
  root: string;       // the Entry's Root as written in the Lexicon
  lang: 'bn' | 'en' | 'banglish' | 'hinglish';
  severity: 'mild' | 'moderate' | 'severe';
  category: 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily';
  explain?: { candidate: string; transformations: Transformation[] };
}
```

When Matches overlap, the longest wins, then the higher Severity, then the one with fewer Transformations, then `en` before `banglish` before `hinglish`.

`explain` lists the Transformations that produced the Match: `lookalike`, `stretch`, `leet`, `strip-symbols`, `wildcard`, `join-separated`, `phonetic-fold`, `bangla-fold`, `suffix` and `embedded`.

```ts
find('ওই মাগির বাচ্চা', { explain: true })[0].explain;
// { candidate: 'মাগির', transformations: ['suffix'] }
```

All types (`Match`, `Filter`, `FilterOptions`, `Entry`, `Severity`, `Category`, `LangId`, …) are exported from the package.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Subpath imports

| Import | Contents |
|---|---|
| `thamen-bhai` | `check`, `find`, `clean`, `createFilter` with all four Languages bundled |
| `thamen-bhai/core` | `createFilter` only, no Lexicon |
| `thamen-bhai/bn` | The `bn` Language module: Bengali script |
| `thamen-bhai/banglish` | The `banglish` Language module: Bangla in Latin script |
| `thamen-bhai/hinglish` | The `hinglish` Language module: Hindi in Latin script |
| `thamen-bhai/en` | The `en` Language module: English |
| `thamen-bhai/ai` | `createHybridFilter` and the Judges; no Lexicon (see [AI layer](#ai-layer-thamen-bhaiai)) |

For the smallest bundle, import `thamen-bhai/core` and pass the Language modules you need:

```ts
import { createFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';
import { bn } from 'thamen-bhai/bn';

const filter = createFilter({ languages: [en, bn] });  // modules, not strings
filter.find('what the fuck, খানকি, khanki');
// 'fuck' (en) and 'খানকি' (bn); the Banglish 'khanki' is not checked
```

> **Bundle size vs. runtime toggles.** `createFilter({ languages: ['en'] })` on the main entry switches the other Languages off at runtime, but **they stay in your bundle**. Only the subpath API makes the bundle smaller.

Every entry point works with both `import` and `require`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Languages

A Language is a script plus a set of matching rules, not the origin of a word.

| `lang` | Text | Rules |
|---|---|---|
| `en` | Latin script | English suffixes (`-ing`, `-ed`, `-er`, `-s`, …), no folding |
| `banglish` | Bangla written in Latin script | Phonetic Folding (`sh`/`s`, `kh`/`k`, `bh`/`v`, `aa`/`a`, …) and Bangla suffixes on Latin stems (`-er`, `-gula`, `-ta`, …) |
| `hinglish` | Hindi written in Latin script | Hinglish Phonetic Folding (`bh`/`b`, `w`/`v`, `jh`/`j`, `aa`/`a`, …) and Hindi inflections (`-e`, `-on`, `-o` back to `-a`; `-iyon` back to `-i`) |
| `bn` | Bengali script | Bangla Folding (`ি`/`ী`, `শ`/`ষ`/`স`, `ন`/`ণ`, …) and Bangla suffixes (`-ের`, `-গুলো`, `-টা`, …) |

A word belongs to the Language whose rules catch it. So `ফাক` (English in Bengali script) is a `bn` Match, and it is still caught when `en` is off. Latin words go through `en`, `banglish` and `hinglish`. When several match the same text, `en` wins, then `banglish`. A Hindi-origin word that the Banglish Lexicon also holds, such as `chutiya`, keeps `lang: 'banglish'`.

Left out of `hinglish` on purpose: `mc` and `bc` (MC, BC, "because"), bare `suar` (pork dishes), `kamini` (a Bangla name and flower). Add them with `extraWords` if your platform needs them. Two collisions are accepted and documented: `Lund` (the Swedish city) and `laude` in "summa cum laude".

### Severity

| Severity | Meaning | Examples |
|---|---|---|
| `mild` | Rude, but common in casual speech | `damn`, `crap`, `shala`, `gu`, `bakchod`, `আবাল` |
| `moderate` | Clearly vulgar or insulting | `shit`, `bitch`, `bal`, `kamina`, `হারামি` |
| `severe` | The strongest profanity, and slurs | `fuck`, `khanki`, `lund`, `gusti mari`, `মাদারচোদ`, `malaun` |

**Review and food platforms.** With `minSeverity: 'moderate'`, `baler restaurant` is still blocked (`bal` is moderate). But mild words pass, such as `gu` in `khabar ta gu er moto` ("the food is like shit") and `shala`. To catch them, keep the default `minSeverity: 'mild'`. Or use the [AI layer](#ai-layer-thamen-bhaiai), which sends mild Matches to the Judge so it can tell banter and food criticism from abuse. These Severities are pinned by a contract test.

### Category

| Category | Covers |
|---|---|
| `sexual` | Sexual acts, genitals, and words for sex workers used as abuse |
| `slur` | Attacks on ethnicity, race, religion, disability, sexuality, gender identity or class |
| `insult` | Insults aimed at a person, including compounds such as `motherfucker` or `khankir pola` |
| `religious` | Blasphemy and religious oaths used as profanity (slurs against a religion's followers are `slur`) |
| `bodily` | Excretion and body parts used crudely |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Masking

`clean` masks every Match Cluster by Cluster: one mask per visible character, so a Bengali letter and its vowel signs become one `*`. Separators such as dots and spaces stay.

| Input | `clean(input)` |
|---|---|
| `b.a.l.e.r` | `*.*.*.*.*` |
| `khankir pola` | `******* ****` |
| `f*ck` | `****` |
| `f🍆ck` | `****` |
| `sh!t` | `****` |
| `fuck!` | `****!` |
| `ওই খানকি` | `ওই ***` |

```ts
clean('ওই খানকি', { keepFirst: true });                          // 'ওই খা**' (the first Cluster stays whole)
clean('what the fuck', { mask: '#' });                           // 'what the ####'
clean('what the fuck', { replacer: (m) => `[${m.category}]` });  // 'what the [sexual]'
```

Text outside Matches, and its casing, is never changed.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## AI layer (`thamen-bhai/ai`)

Static rules cannot read intent: veiled insults, sarcasm, threats, brand-new slang, or a curse that stops mid-way. `createHybridFilter` runs your Filter first, then asks a **Judge** (an LLM, or your own function) about everything the rules did not block. It returns a **Verdict**.

### $0 setup in three steps

**1. Get two free keys. Neither needs a credit card.**

| Provider | Where | Role |
|---|---|---|
| Google AI Studio | [aistudio.google.com](https://aistudio.google.com/) → Get API key | Primary Judge: `gemini-3.5-flash-lite` |
| Groq Console | [console.groq.com/keys](https://console.groq.com/keys) → Create API key | Fallback Judge: `openai/gpt-oss-20b` |

**2. Put them in `.env`** (and keep `.env` out of git):

```sh
GEMINI_API_KEY=your-gemini-key
GROQ_API_KEY=your-groq-key
```

**3. Build the hybrid Filter once:**

```ts
import { createFilter } from 'thamen-bhai';
import { createHybridFilter, gemini, groq } from 'thamen-bhai/ai';

const hybrid = createHybridFilter({
  filter: createFilter(),
  // A fallback chain: Gemini first, Groq if Gemini fails or is rate-limited.
  judge: [
    gemini({ apiKey: process.env.GEMINI_API_KEY!, model: 'gemini-3.5-flash-lite' }),
    groq({
      apiKey: process.env.GROQ_API_KEY!,
      model: 'openai/gpt-oss-20b',
      extraBody: { reasoning_effort: 'low' },
    }),
  ],
  context: 'restaurant reviews on a Bangladeshi food delivery platform',
});

const verdict = await hybrid.check(review.text);
// {
//   action: 'block' | 'review' | 'allow',
//   flagged: boolean,          // action !== 'allow'
//   confidence: number,        // 0 to 1
//   category?: 'insult' | 'harassment' | 'threat' | …,
//   severity?: 'mild' | 'moderate' | 'severe',
//   reason: string,            // short; from the rules or the Judge
//   source: 'rules' | 'ai',
//   matches: Match[],          // the Layer 1 Matches
//   degraded?: 'timeout' | 'rate-limited' | 'error' | 'invalid-response' | 'circuit-open',
//   cached?: boolean,
//   judge?: string,            // e.g. 'gemini:gemini-3.5-flash-lite'
// }
```

`openai/gpt-oss-120b` on Groq is an alternative fallback. Groq's `openai/gpt-oss-safeguard-20b` is a policy-following safety model, but its free tier allows only 3 requests a minute, so it is in the eval for comparison only. Free-tier limits change and vary by account; check your consoles. No model is built in: you always name one. Check your choice against your own traffic with the [eval harness](eval/README.md).

**Self-hosted instead.** Any OpenAI-compatible server works, such as Ollama or vLLM. No key leaves your machine:

```ts
import { createFilter } from 'thamen-bhai';
import { createHybridFilter, openAICompatible } from 'thamen-bhai/ai';

const hybrid = createHybridFilter({
  filter: createFilter(),
  judge: openAICompatible({
    name: 'ollama',
    baseUrl: 'http://localhost:11434/v1',  // '/chat/completions' is appended
    model: 'llama3.1:8b',                  // any model you have pulled
  }),
  timeoutMs: 10_000,                       // local models are slower than hosted ones
});
```

If your server rejects JSON schemas, add `responseFormat: 'json_object'`.

### How a Verdict is made

1. A **moderate or severe Match blocks**, with `source: 'rules'` and no AI call. No Judge answer can undo it, so a prompt injection can at worst make the Judge allow text the rules already passed.
2. Everything else goes to the Judge, including **mild Matches**, which are sent as hints. The Judge reads them in your `context`: `shala` as banter, `gu er moto khabar` as food criticism, or as abuse.
3. The Judge's confidence becomes an Action through `thresholds`: `block` at 0.8 or more, `review` at 0.5 or more, else `allow`. A text that tries to instruct the Judge goes at least to `review`.
4. **If no Judge answers** (timeout, rate limit, outage, malformed answer), `onJudgeError` decides. The default is `allow`, because Layer 1 already passed the text. The Verdict is marked `degraded`. Set `onJudgeError: 'review'` to hold such texts for people instead.

### Options

| Option | Default | Meaning |
|---|---|---|
| `filter` | required | Your Layer 1 Filter. The AI layer bundles no Lexicon. |
| `judge` | required | A Judge, or an array tried in order. |
| `context` | none | Where the texts appear. Written by you, never by users: it goes into the system prompt. |
| `policy` | none | Extra `{ allow?: string[], block?: string[] }` bullets for the built-in policy. |
| `thresholds` | `{ block: 0.8, review: 0.5 }` | Confidence needed to block or review a violation. |
| `timeoutMs` | `2500` | Budget for all Judge calls of one check, retries included. |
| `onJudgeError` | `'allow'` | The Action when no Judge answers. |
| `cache` | in-memory, 500 entries, 24 h | `false`, `{ max, ttlMs }`, or your own `{ get, set }` store (Redis, Workers KV). |
| `maxAiChars` | `2000` | Only this much text goes to the Judge. Layer 1 always checks all of it. |
| `circuitBreaker` | `{ failures: 5, cooldownMs: 30000 }` | After this many failed checks in a row, skip the Judge for the cooldown. |

`hybrid.check(text, { signal, context })` takes an `AbortSignal` (stop waiting, such as when the client disconnects) and a per-call `context` that replaces the Filter's.

### Judges

- `gemini({ apiKey, model })` calls the Gemini API.
- `openAICompatible({ baseUrl, apiKey?, model })` works with any Chat Completions API, including Ollama and vLLM for self-hosted models.
- `groq`, `openrouter` and `openai` are presets of it.
- `customJudge(id, fn)` wraps your own function.

Every adapter accepts a `fetch` option. If a model rejects JSON schemas, set `responseFormat: 'json_object'`.

**Resilience.**
- One timeout budget covers the whole chain.
- A rate-limited or failing provider is retried once, when its `Retry-After` fits the budget, and then the next Judge is tried.
- A circuit breaker stops a dead provider from adding latency to every request.
- Identical concurrent checks share one call.
- Answers are cached by a hash of the text, context and Judges, so repeated texts cost nothing.

**Security.**
- **Keep API keys on the server.** Never ship the hybrid Filter to browsers with a key.
- User text never enters the system prompt. It is framed by random per-request delimiters, and the Judge's answer must repeat them.
- Answers must match a strict JSON schema; anything else counts as `invalid-response`.
- `context` and `policy` are trusted input: never build them from user data.

The AI layer runs wherever `fetch` and `crypto.subtle` exist: Node ≥ 20, Bun, Deno, Cloudflare Workers and browsers. It adds no dependencies. Apps that never import `thamen-bhai/ai` bundle none of it, and the synchronous `check`, `find` and `clean` never touch the network. See [ADR-0006](docs/adr/0006-optional-ai-judge-escalates-only.md) for the design.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Wiring it into your project

Four copy-paste recipes. Each one builds its Filters once and reuses them for every request.

### 1. Shared singleton (`lib/moderation.ts`)

`createFilter` does all Lexicon preprocessing, and `createHybridFilter` holds the cache and circuit breaker. Build both once per process and import them everywhere:

```ts
// lib/moderation.ts
import { createFilter } from 'thamen-bhai';
import { createHybridFilter, gemini, groq } from 'thamen-bhai/ai';

const { GEMINI_API_KEY, GROQ_API_KEY } = process.env;
if (!GEMINI_API_KEY || !GROQ_API_KEY) {
  throw new Error('Set GEMINI_API_KEY and GROQ_API_KEY');
}

/** Layer 1: sync, offline. Use it alone where you need no AI. */
export const filter = createFilter();

/** Layer 1 + Layer 2: returns a Verdict. */
export const moderation = createHybridFilter({
  filter,
  judge: [
    gemini({ apiKey: GEMINI_API_KEY, model: 'gemini-3.5-flash-lite' }),
    groq({
      apiKey: GROQ_API_KEY,
      model: 'openai/gpt-oss-20b',
      extraBody: { reasoning_effort: 'low' },
    }),
  ],
  context: 'restaurant reviews on a Bangladeshi food delivery platform',
});
```

### 2. Express / Node.js API route

Every Action gets its own outcome: `block` is rejected, `review` is saved for a moderator with an audit record, and `allow` is published.

```ts
// server.ts
import express from 'express';
import { moderation } from './lib/moderation';
import { db } from './db'; // your data layer

const app = express();
app.use(express.json({ limit: '16kb' })); // your own input limit

app.post('/reviews', async (req, res) => {
  const text: unknown = req.body?.text;
  if (typeof text !== 'string' || text.trim() === '') {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  const verdict = await moderation.check(text);
  const audit = {
    source: verdict.source,         // 'rules' or 'ai'
    category: verdict.category,
    confidence: verdict.confidence,
    reason: verdict.reason,
    judge: verdict.judge,           // which Judge answered
    degraded: verdict.degraded,     // set when no Judge answered
  };

  switch (verdict.action) {
    case 'block':
      res.status(400).json({ error: 'This review breaks our community guidelines.' });
      return;
    case 'review': {
      const saved = await db.reviews.insert({ text, status: 'pending_review', moderation: audit });
      res.status(202).json({ id: saved.id, status: 'pending_review' });
      return;
    }
    case 'allow': {
      const saved = await db.reviews.insert({ text, status: 'published', moderation: audit });
      res.status(201).json({ id: saved.id, status: 'published' });
      return;
    }
  }
});

app.listen(3000);
```

`moderation.check` does not reject when a provider fails: it returns a `degraded` Verdict. It rejects only for a non-string input or an aborted `signal`. Log `audit` for blocks too if you want to measure false positives.

### 3. Next.js (client + server split)

Layer 1 is synchronous and offline, so it can run in the browser for instant feedback as the user types. The Judge runs only on the server, so API keys never reach the browser.

```tsx
// app/reviews/review-form.tsx
'use client';
import { type FormEvent, useState } from 'react';
import { check } from 'thamen-bhai';

export function ReviewForm() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const hasProfanity = check(text); // sync, sub-millisecond: fine on every keystroke

  async function submit(event: FormEvent) {
    event.preventDefault();
    const response = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const body = await response.json();
    setStatus(response.ok ? body.status : body.error);
  }

  return (
    <form onSubmit={submit}>
      <textarea value={text} onChange={(event) => setText(event.target.value)} />
      {hasProfanity && <p role="alert">Please keep it civil.</p>}
      <button type="submit" disabled={hasProfanity}>Post review</button>
      {status && <p>{status}</p>}
    </form>
  );
}
```

```ts
// app/api/reviews/route.ts
import { moderation } from '@/lib/moderation'; // add `import 'server-only';` at its top

export async function POST(request: Request) {
  const { text } = await request.json();
  if (typeof text !== 'string' || text.trim() === '') {
    return Response.json({ error: 'text is required' }, { status: 400 });
  }

  // Stop waiting if the client goes away.
  const verdict = await moderation.check(text, { signal: request.signal });
  if (verdict.action === 'block') {
    return Response.json({ error: 'This review breaks our community guidelines.' }, { status: 400 });
  }
  const status = verdict.action === 'review' ? 'pending_review' : 'published';
  // await db.reviews.insert({ text, status, moderation: { source: verdict.source, … } });
  return Response.json({ status }, { status: verdict.action === 'review' ? 202 : 201 });
}
```

- The client check is for user experience only. Anyone can skip it, so the server always decides.
- Keep the keys in `GEMINI_API_KEY` and `GROQ_API_KEY`, never `NEXT_PUBLIC_*`, and import `lib/moderation.ts` only from server code. A Server Action works the same way: `'use server'`, then `await moderation.check(text)`.
- The main entry bundles all four Lexicons into the client. For a smaller client bundle, use `createFilter` from `thamen-bhai/core` with only the Language modules you need (see [Subpath imports](#subpath-imports)).

### 4. Edge / Cloudflare Workers with a KV cache

Workers have no `process.env`: secrets arrive on `env` with each request. Build the hybrid Filter on the first request and keep it for the life of the isolate. A Workers KV cache shares Judge answers across isolates, so a repeated text costs one AI call worldwide.

```ts
// src/worker.ts
import { createFilter } from 'thamen-bhai';
import {
  type CachedJudgement,
  createHybridFilter,
  gemini,
  groq,
  type HybridFilter,
  type VerdictCache,
} from 'thamen-bhai/ai';

interface Env {
  GEMINI_API_KEY: string; // wrangler secret put GEMINI_API_KEY
  GROQ_API_KEY: string;   // wrangler secret put GROQ_API_KEY
  VERDICTS: KVNamespace;  // a KV binding in wrangler.toml
}

function kvCache(kv: KVNamespace): VerdictCache {
  return {
    async get(key) {
      return (await kv.get<CachedJudgement>(key, 'json')) ?? undefined;
    },
    async set(key, value, ttlMs) {
      // KV needs a TTL of at least 60 s.
      const expirationTtl = Math.max(60, Math.ceil(ttlMs / 1000));
      await kv.put(key, JSON.stringify(value), { expirationTtl });
    },
  };
}

let hybrid: HybridFilter | undefined;

function getHybrid(env: Env): HybridFilter {
  hybrid ??= createHybridFilter({
    filter: createFilter(),
    judge: [
      gemini({ apiKey: env.GEMINI_API_KEY, model: 'gemini-3.5-flash-lite' }),
      groq({ apiKey: env.GROQ_API_KEY, model: 'openai/gpt-oss-20b', extraBody: { reasoning_effort: 'low' } }),
    ],
    context: 'restaurant reviews on a Bangladeshi food delivery platform',
    cache: kvCache(env.VERDICTS),
  });
  return hybrid;
}

export default {
  async fetch(request, env) {
    const { text } = await request.json<{ text: string }>();
    const verdict = await getHybrid(env).check(text, { signal: request.signal });
    const status = verdict.action === 'block' ? 400 : verdict.action === 'review' ? 202 : 201;
    return Response.json({ action: verdict.action }, { status });
  },
} satisfies ExportedHandler<Env>;
```

The cache only needs `get` and `set`; both may be sync or async. Errors from your store are ignored, so a cache outage never blocks a check. The same store on Redis (`node-redis`):

```ts
const redisCache: VerdictCache = {
  get: async (key) => {
    const value = await redis.get(key);
    return value ? (JSON.parse(value) as CachedJudgement) : undefined;
  },
  set: async (key, value, ttlMs) => {
    await redis.set(key, JSON.stringify(value), { PX: ttlMs });
  },
};
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Eval and performance

**Layer 1.** Matching time grows linearly with input length; CI checks this on inputs up to 100,000 characters. On typical text a check takes well under a millisecond: about 0.7 ms on average for 1,000 characters of mixed Bangla, Banglish and English with the shipped Lexicons (`npm run bench`).

**Layer 2.** The v0.2.0 live eval ran 111 Bangla, Banglish, Hinglish, English and code-switched cases through the full hybrid Filter, with the recommended chain `gemini-3.5-flash-lite` → `groq:openai/gpt-oss-20b`:

| Metric | Result |
|---|---|
| Clear abuse caught (cases labelled `block`, flagged) | **100%** (41 / 41) |
| Flagged precision (`review` or `block`) | **96.8%** |
| Flagged recall | **93.8%** |
| Latency p50 / p95 (Judge calls) | **913 ms** / **1361 ms** |
| Degraded Verdicts | **0** |

The seed labels still need review by native speakers, and your traffic is not the eval's. Run the [eval harness](eval/README.md) against your own cases before you enforce Verdicts.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Runtimes

| Runtime | Status |
|---|---|
| Node.js ≥ 20 | Tested in CI on 20, 22 and 24, ESM and CJS |
| Bun | Packed tarball smoke-tested in CI |
| Deno | Packed tarball smoke-tested in CI |
| Cloudflare Workers | Packed tarball smoke-tested in CI on workerd |
| Vercel Edge, modern browsers | Supported: standard ES2020, no Node APIs, no `Intl.Segmenter` |

The smoke tests also run the AI layer, with an offline `fetch` that returns a real `Response`.

## Input size and errors

Matching time grows linearly with input length, and CI checks this on inputs up to 100,000 characters. So the library sets **no input-size limit**. Choose your own limit for your platform, as you would for any request body.

The AI layer sends at most `maxAiChars` characters to the Judge.

`check`, `find` and `clean` throw `TypeError` when the input is not a string. An empty string gives `false`, `[]` and `''`. `createFilter` throws `TypeError` for an unknown Language, an invalid Severity or Category, an Entry with an empty Root, or an Embedded Entry that is a phrase or too short.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contributing

The Lexicons need native speakers. The fastest ways to help:

- [Report a false positive](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=false_positive.yml): innocent text that gets matched.
- [Request a Lexicon change](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=lexicon_request.yml): a missed word, or a wrong Severity or Category.
- [Report a bug](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=bug_report.yml).

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the fixture and False-positive Suite rules, and the licensing policy: Lexicons are original work, never copied from other lists. Report security issues privately, as described in [SECURITY.md](SECURITY.md). Release notes are in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)

<p align="right">(<a href="#readme-top">back to top</a>)</p>
