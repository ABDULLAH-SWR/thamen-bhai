<a id="readme-top"></a>

<div align="center">

# thamen-bhai

**বাংলা, বাংলিশ, হিংলিশ ও ইংরেজি লেখার জন্য গালি ও slur ফিল্টার। এক বাক্যে কয়েকটি ভাষা মিশে থাকলেও কাজ করে। উদ্দেশ্য বোঝার জন্য একটি ঐচ্ছিক AI স্তরও আছে।**

[English](README.md) | বাংলা

[![npm version](https://img.shields.io/npm/v/thamen-bhai.svg)](https://www.npmjs.com/package/thamen-bhai)
[![CI](https://github.com/ABDULLAH-SWR/thamen-bhai/actions/workflows/ci.yml/badge.svg)](https://github.com/ABDULLAH-SWR/thamen-bhai/actions/workflows/ci.yml)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![TypeScript](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](https://www.typescriptlang.org/)
[![MIT license](https://img.shields.io/npm/l/thamen-bhai.svg)](LICENSE)

[দ্রুত শুরু](#quick-start) · [অ্যাপে যুক্ত করুন](#wiring) · [AI স্তর](#ai-layer) · [False positive জানান](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=false_positive.yml) · [শব্দ যোগের অনুরোধ](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=lexicon_request.yml)

</div>

> **সতর্কতা:** এই README, `src/lexicon/` ফোল্ডারের Lexicon, টেস্ট ফিক্সচার ও eval case-এ বাংলা, বাংলিশ, হিংলিশ ও ইংরেজি গালি ও অপমানসূচক শব্দ আছে। লাইব্রেরি যাতে এগুলো ধরতে পারে, সেজন্যই এগুলো রাখা হয়েছে।

thamen-bhai (থামেন ভাই) চ্যাট মেসেজ, কমেন্ট, রিভিউ ও ইউজারনেমে গালি ও অপমানসূচক শব্দ (slur) খুঁজে বের করে। প্রতিটি Match-এর অবস্থান, Severity (তীব্রতা) ও Category (ধরন) জানায়, আর চাইলে শব্দগুলো ঢেকে (mask) দেয়। এই স্তরটি synchronous, অফলাইনে চলে, আর কোনো dependency লাগে না।

ঐচ্ছিক দ্বিতীয় স্তর [`thamen-bhai/ai`](#ai-layer) একটি LLM-কে জিজ্ঞেস করে, যা স্থির নিয়মে ধরা যায় না তা নিয়ে: আড়ালে করা অপমান, ব্যঙ্গ, নতুন slang। এটি `allow`, `review` বা `block` সিদ্ধান্ত দেয়।

<details>
<summary><strong>সূচিপত্র</strong></summary>

- [দ্রুত শুরু](#quick-start)
- [এক নজরে গঠন](#architecture)
- [কেন thamen-bhai?](#why)
- [API](#api): [`createFilter`](#create-filter), [`Match`](#match)
- [Subpath import](#subpaths)
- [ভাষা](#languages): [Severity](#severity), [Category](#category)
- [ঢেকে দেওয়া (masking)](#masking)
- [AI স্তর (`thamen-bhai/ai`)](#ai-layer): [$0 সেটআপ](#ai-setup), [Verdict যেভাবে তৈরি হয়](#how-verdict), [অপশন](#ai-options), [Judge](#judges)
- [আপনার প্রজেক্টে যুক্ত করা](#wiring): [Singleton](#recipe-singleton), [Express](#recipe-express), [Next.js](#recipe-nextjs), [Workers](#recipe-workers)
- [Eval ও পারফরম্যান্স](#eval)
- [Runtime](#runtimes)
- [লেখার আকার ও ত্রুটি](#errors)
- [অবদান রাখুন](#contributing)
- [লাইসেন্স](#license)

</details>

<a id="quick-start"></a>

## দ্রুত শুরু

```sh
npm install thamen-bhai
```

```ts
import { check, find, clean, createFilter } from 'thamen-bhai';

// ইংরেজি, প্রচলিত ফাঁকিসহ
check('what the f*ck');                        // true
check('Global herbal balcony in Scunthorpe');  // false

// বাংলিশ: বানানের ভিন্নতা ও প্রত্যয়
check('oi kuttar baccha');                     // true
check('kal maggi kheye kuti kuti kore kagoj ketechi');  // false

// বাংলা, নির্দিষ্ট বাগধারাসহ
clean('ওই কুত্তির বাচ্চা');                       // 'ওই *** বাচ্চা'
check('কুটির শিল্প');                            // false
check('tor gushti mari');                      // true: দুটি নির্দোষ শব্দ নয়, একটি বাগধারা
check('mosha mari');                           // false

// হিংলিশ (লাতিন লিপিতে হিন্দি)
clean('abe lodu, kamine log');                 // 'abe ****, ****** log'
check('what a blunder, China trip');           // false

// মিশ্র লেখা: এক বাক্যে তিন ভাষা
find('ভাই tui ekta বোকাচোদা, what the fuck');
// [
//   { start: 13, end: 21, text: 'বোকাচোদা', root: 'বোকাচোদা', lang: 'bn', severity: 'severe', category: 'insult' },
//   { start: 32, end: 36, text: 'fuck', root: 'fuck', lang: 'en', severity: 'severe', category: 'sexual' }
// ]

// নিজের Filter: একবার তৈরি করুন, বারবার ব্যবহার করুন
const filter = createFilter({
  minSeverity: 'moderate',
  extraWords: { banglish: [{ root: 'gadha', severity: 'moderate', category: 'insult' }] },
});
filter.check('oi shala');          // false: 'shala' mild
filter.check('tui ekta gadhaa');   // true: আপনার Entry, বাংলিশ folding-সহ
filter.clean('tor baler kotha');   // 'tor ***** kotha'
```

<a id="architecture"></a>

### এক নজরে গঠন

```text
লেখা ─▶ স্তর ১: Filter (sync, অফলাইন, 0 dependency)
          ├─ moderate/severe Match? ─▶ block                    (source: 'rules', AI ডাকা হয় না)
          └─ পরিষ্কার, বা শুধু mild? ─▶ স্তর ২: Judge (ঐচ্ছিক AI)
                                           └─▶ allow | review | block
                                               উত্তর নেই? ─▶ onJudgeError (ডিফল্ট allow: fail-open)
```

শুধু স্তর ১ দিলে আপনি Match পান, আর কী করবেন তা আপনি ঠিক করেন। উদ্দেশ্য নিয়ে Verdict চাইলে স্তর ২ যোগ করুন।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="why"></a>

## কেন thamen-bhai?

- **মানুষ আসলে যেভাবে বাংলা লেখে, সেভাবেই তৈরি।** বাংলিশের কোনো নির্দিষ্ট বানান নেই, তাই Phonetic Folding `shala`, `sala` ও `shaala`-কে একই শব্দ ধরে। Bangla Folding `মাগি` ও `মাগী`-কে একই শব্দ ধরে। বাংলা ও বাংলিশ প্রত্যয় বাদ দিয়ে মেলায়, তাই `magi` দিয়ে `magigula` আর `মাগি` দিয়ে `মাগির`-ও ধরা পড়ে।
- **হিংলিশও ধরে।** বাংলাদেশি ব্যবহারকারীরা প্রায়ই লাতিন লিপিতে হিন্দি গালি দেয়। `hinglish` ভাষার নিজস্ব folding (`bhadwa` = `bhadva` = `badwa`) আর হিন্দি রূপান্তর (`kamine`, `chutiyon`) আছে, আর এটি ডিফল্টভাবে চালু।
- **প্রচলিত ফাঁকি ধরে:** `f*ck`, `sh1t`, `fuuuck`, `b.a.l.e.r`, `মা গি`, `খ.া.ন.কি`, লাতিন অক্ষরে accent ও Zalgo চিহ্ন (`fück`, `f̸u̸c̸k̸`), সিরিলিক দেখতে-একই অক্ষর আর অদৃশ্য (zero-width) অক্ষর।
- **ভুল ধরা (false positive) ঠেকানোর ব্যবস্থা।** ছোট Root শুধু পুরো শব্দ হিসেবে মেলে, তাই `global`, `Iqbal` বা `balcony`-র ভেতরে `bal` কখনো ধরা পড়ে না। দুই লিপিতে জেলা, নাম, খাবার ও প্রতিদিনের শব্দ নিয়ে একটি False-positive Suite CI-তে চলে, যেখানে `maggi`, `kuti kuti`, `kutir shilpo` ও `নেড়ে`-র মতো ফাঁদ আছে। নতুন Embedded Entry-তে একজন reviewer-এর অনুমোদন লাগে।
- **কেন মিলল, তা জানায়।** `find(text, { explain: true })` দেখায় কোন normalized Candidate মিলেছে আর কোন Transformation-এ।
- **কোনো runtime dependency নেই।** ESM ও CJS, TypeScript type সঙ্গেই আছে, `sideEffects: false`, npm provenance-সহ প্রকাশিত।
- **Subpath দিয়ে ছোট bundle।** শুধু দরকারি ভাষাগুলো import করুন, বাকিগুলো bundler বাদ দিয়ে দেয়।
- **সব জায়গায় চলে।** Node ≥ 20, Bun, Deno, Cloudflare Workers, Vercel Edge ও আধুনিক ব্রাউজার। `Intl.Segmenter` লাগে না।
- **Linear সময়, ইনপুটে সীমা নেই।** লেখা যত লম্বা, সময় ঠিক সেই অনুপাতে বাড়ে।
- **উদ্দেশ্য বোঝার জন্য ঐচ্ছিক AI স্তর।** `thamen-bhai/ai` শুধু `fetch` দিয়ে একটি LLM Judge যোগ করে, কোনো dependency লাগে না, আর বিনামূল্যের tier-এ চলতে পারে। নিয়মে block হলে সেটাই চূড়ান্ত, তাই AI কেবল সিদ্ধান্ত আরও কড়া করতে পারে।

নিয়মভিত্তিক স্তর শুধু গালি ও slur দেখে। AI স্তর হয়রানি, ঘৃণা ও হুমকিও চিহ্নিত করতে পারে। ফোন নম্বর বা ইমেইল, স্প্যাম লিংক ও sentiment এর বাইরে।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="api"></a>

## API

| ফাংশন | ফেরত দেয় |
|---|---|
| `check(text)` | লেখায় অন্তত একটি Match থাকলে `true` |
| `find(text, { explain? })` | `Match[]`, `start` অনুযায়ী সাজানো, একটি আরেকটির ওপর পড়ে না |
| `clean(text, { mask?, keepFirst?, replacer? })` | সব Match ঢাকা লেখা |
| `createFilter(options?)` | নিজস্ব `check`, `find` ও `clean`-সহ একটি অপরিবর্তনীয় (immutable) `Filter` |

ওপরের `check`, `find` ও `clean` চারটি ভাষা চালু রাখা একটি ডিফল্ট Filter ব্যবহার করে। প্রথমবার ডাকলে Filter তৈরি হয়, তারপর সেটাই আবার ব্যবহার হয়। তাই শুধু import করলে খরচ প্রায় নেই, Workers-এর cold start-এও।

<a id="create-filter"></a>

### `createFilter(options)`

Lexicon-এর সব প্রস্তুতি `createFilter`-এ হয়। তাই প্রতিটি Filter একবার তৈরি করে বারবার ব্যবহার করুন।

```ts
const filter = createFilter({
  languages: ['en', 'bn'],           // ডিফল্ট: চারটিই
  minSeverity: 'moderate',           // mild Entry বাদ
  categories: ['slur', 'religious'], // ডিফল্ট: পাঁচটিই
  exclude: ['damn'],                 // আপনার প্ল্যাটফর্মে চলে এমন built-in Root বাদ দিন
  extraWords: { bn: [{ root: 'ধুর', severity: 'mild', category: 'insult' }] },
  extraAllow: ['magi'],              // এই শব্দের ভেতরের সব Match বাতিল
});

filter.check(text);
filter.find(text, { explain: true });
filter.clean(text, { mask: '#', keepFirst: true });
```

| অপশন | ডিফল্ট | অর্থ |
|---|---|---|
| `languages` | `['en', 'bn', 'banglish', 'hinglish']` | কোন ভাষাগুলো যাচাই হবে। Subpath API-তে string নয়, Language module। |
| `minSeverity` | `'mild'` | এই Severity বা তার ওপরের Entry রাখে। |
| `categories` | পাঁচটিই | শুধু এই Category-গুলো রাখে। |
| `exclude` | `[]` | যে built-in Root বাদ যাবে। |
| `extraWords` | `{}` | প্রতিটি ভাষার জন্য আপনার নিজের Entry: `{ root, severity, category, variants?, embedded?, suffixes? }`। built-in Entry-র মতোই folding ও প্রত্যয়ের নিয়ম পায়। |
| `extraAllow` | `[]` | যে শব্দের ভেতরের সব Match বাতিল হবে। |

<a id="match"></a>

### `Match`

```ts
interface Match {
  start: number;      // আপনার মূল লেখায় UTF-16 index
  end: number;        // exclusive: text.slice(start, end) === match.text
  text: string;
  root: string;       // Lexicon-এ যেভাবে লেখা, Entry-র সেই Root
  lang: 'bn' | 'en' | 'banglish' | 'hinglish';
  severity: 'mild' | 'moderate' | 'severe';
  category: 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily';
  explain?: { candidate: string; transformations: Transformation[] };
}
```

ওপরে-পড়া Match-এর মধ্যে লম্বাটি জেতে; তারপর বেশি Severity, তারপর কম Transformation, তারপর ক্রম `en`, `banglish`, `hinglish`।

`explain` জানায় কোন Transformation-এ Match হয়েছে: `lookalike`, `stretch`, `leet`, `strip-symbols`, `wildcard`, `join-separated`, `phonetic-fold`, `bangla-fold`, `suffix` ও `embedded`।

```ts
find('ওই মাগির বাচ্চা', { explain: true })[0].explain;
// { candidate: 'মাগির', transformations: ['suffix'] }
```

সব type (`Match`, `Filter`, `FilterOptions`, `Entry`, `Severity`, `Category`, `LangId`, …) প্যাকেজ থেকেই export করা।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="subpaths"></a>

## Subpath import

| Import | যা আছে |
|---|---|
| `thamen-bhai` | চার ভাষাসহ `check`, `find`, `clean`, `createFilter` |
| `thamen-bhai/core` | শুধু `createFilter`, কোনো Lexicon নেই |
| `thamen-bhai/bn` | `bn` Language module: বাংলা লিপি |
| `thamen-bhai/banglish` | `banglish` Language module: লাতিন লিপিতে বাংলা |
| `thamen-bhai/hinglish` | `hinglish` Language module: লাতিন লিপিতে হিন্দি |
| `thamen-bhai/en` | `en` Language module: ইংরেজি |
| `thamen-bhai/ai` | `createHybridFilter` ও Judge-গুলো; কোনো Lexicon নেই ([AI স্তর](#ai-layer) দেখুন) |

সবচেয়ে ছোট bundle-এর জন্য `thamen-bhai/core` import করে শুধু দরকারি Language module দিন:

```ts
import { createFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';
import { bn } from 'thamen-bhai/bn';

const filter = createFilter({ languages: [en, bn] });  // string নয়, module
filter.find('what the fuck, খানকি, khanki');
// 'fuck' (en) আর 'খানকি' (bn); বাংলিশ 'khanki' দেখা হয় না
```

> **Bundle-এর আকার বনাম runtime-এ বন্ধ করা।** মূল entry-তে `createFilter({ languages: ['en'] })` লিখলে বাকি ভাষাগুলো runtime-এ বন্ধ থাকে, কিন্তু **আপনার bundle-এ থেকেই যায়**। bundle ছোট করার একমাত্র উপায় subpath API।

প্রতিটি entry point `import` ও `require` দুভাবেই চলে।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="languages"></a>

## ভাষা

এখানে ভাষা (Language) মানে লিপি আর মেলানোর নিয়মের একটি সেট, শব্দটি কোন ভাষা থেকে এসেছে তা নয়।

| `lang` | লেখা | নিয়ম |
|---|---|---|
| `en` | লাতিন লিপি | ইংরেজি প্রত্যয় (`-ing`, `-ed`, `-er`, `-s`, …), কোনো folding নেই |
| `banglish` | লাতিন লিপিতে লেখা বাংলা | Phonetic Folding (`sh`/`s`, `kh`/`k`, `bh`/`v`, `aa`/`a`, …) আর লাতিন শব্দে বাংলা প্রত্যয় (`-er`, `-gula`, `-ta`, …) |
| `hinglish` | লাতিন লিপিতে লেখা হিন্দি | Hinglish Phonetic Folding (`bh`/`b`, `w`/`v`, `jh`/`j`, `aa`/`a`, …) আর হিন্দি রূপান্তর (`-e`, `-on`, `-o` থেকে `-a`; `-iyon` থেকে `-i`) |
| `bn` | বাংলা লিপি | Bangla Folding (`ি`/`ী`, `শ`/`ষ`/`স`, `ন`/`ণ`, …) আর বাংলা প্রত্যয় (`-ের`, `-গুলো`, `-টা`, …) |

যে ভাষার নিয়মে শব্দটি ধরা পড়ে, শব্দটি সেই ভাষার। তাই `ফাক` (বাংলা লিপিতে ইংরেজি শব্দ) একটি `bn` Match, আর `en` বন্ধ থাকলেও ধরা পড়ে। লাতিন লিপির শব্দ `en`, `banglish` ও `hinglish` তিন নিয়মেই যাচাই হয়। একাধিক নিয়ম একই অংশে মিললে আগে `en`, তারপর `banglish` জেতে। তাই `chutiya`-র মতো যে হিন্দি শব্দ বাংলিশ Lexicon-এও আছে, সেটি `lang: 'banglish'`-ই থাকে।

ইচ্ছা করে `hinglish`-এ রাখা হয়নি: `mc` ও `bc` (MC, BC, "because"), শুধু `suar` (শূকরের মাংসের পদ), আর `kamini` (বাংলা নাম ও ফুল)। আপনার প্ল্যাটফর্মে দরকার হলে `extraWords` দিয়ে যোগ করুন। দুটি সংঘাত জেনেবুঝে মেনে নেওয়া হয়েছে: `Lund` (সুইডেনের শহর) আর "summa cum laude"-এর `laude`।

<a id="severity"></a>

### Severity (তীব্রতা)

| Severity | অর্থ | উদাহরণ |
|---|---|---|
| `mild` | অভদ্র, তবে আড্ডায় প্রচলিত | `damn`, `crap`, `shala`, `gu`, `bakchod`, `আবাল` |
| `moderate` | স্পষ্টভাবে অশ্লীল বা অপমানজনক | `shit`, `bitch`, `bal`, `kamina`, `হারামি` |
| `severe` | সবচেয়ে কড়া গালি, আর slur | `fuck`, `khanki`, `lund`, `gusti mari`, `মাদারচোদ`, `malaun` |

**রিভিউ ও খাবারের প্ল্যাটফর্ম।** `minSeverity: 'moderate'` দিলেও `baler restaurant` ধরা পড়ে (`bal` moderate)। কিন্তু mild শব্দ পার পেয়ে যায়, যেমন `khabar ta gu er moto`-র `gu`, বা `shala`। এগুলো ধরতে ডিফল্ট `minSeverity: 'mild'` রাখুন। অথবা [AI স্তর](#ai-layer) ব্যবহার করুন: এটি mild Match Judge-এর কাছে পাঠায়, যাতে Judge আড্ডা ও খাবারের সমালোচনাকে গালি থেকে আলাদা করতে পারে। এই Severity-গুলো একটি contract test দিয়ে স্থির রাখা।

<a id="category"></a>

### Category (ধরন)

| Category | যা পড়ে |
|---|---|
| `sexual` | যৌনক্রিয়া, যৌনাঙ্গ, আর গালি হিসেবে যৌনকর্মীদের বোঝানো শব্দ |
| `slur` | জাতিসত্তা, বর্ণ, ধর্ম, প্রতিবন্ধিতা, যৌনতা, লিঙ্গপরিচয় বা শ্রেণি নিয়ে আক্রমণ |
| `insult` | কোনো মানুষকে উদ্দেশ্য করে অপমান, `motherfucker` বা `khankir pola`-র মতো যুক্তশব্দসহ |
| `religious` | ধর্ম অবমাননা, আর গালি হিসেবে ব্যবহৃত ধর্মীয় শপথ (কোনো ধর্মের অনুসারীদের বিরুদ্ধে slur পড়ে `slur`-এ) |
| `bodily` | মলমূত্র ও শরীরের অঙ্গ নিয়ে অশ্লীল শব্দ |

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="masking"></a>

## ঢেকে দেওয়া (masking)

`clean` প্রতিটি Match-কে Cluster ধরে ধরে ঢাকে: চোখে দেখা প্রতিটি অক্ষরে একটি করে mask, তাই একটি বাংলা বর্ণ আর তার কার মিলে একটি `*`। ডট বা স্পেসের মতো বিভাজক (Separator) যেমন আছে তেমনই থাকে।

| লেখা | `clean(লেখা)` |
|---|---|
| `b.a.l.e.r` | `*.*.*.*.*` |
| `khankir pola` | `******* ****` |
| `f*ck` | `****` |
| `f🍆ck` | `****` |
| `sh!t` | `****` |
| `fuck!` | `****!` |
| `ওই খানকি` | `ওই ***` |

```ts
clean('ওই খানকি', { keepFirst: true });                          // 'ওই খা**' (প্রথম Cluster পুরোটা থাকে)
clean('what the fuck', { mask: '#' });                           // 'what the ####'
clean('what the fuck', { replacer: (m) => `[${m.category}]` });  // 'what the [sexual]'
```

Match-এর বাইরের লেখা, আর তার বড়-ছোট হাতের অক্ষর, কখনো বদলায় না।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="ai-layer"></a>

## AI স্তর (`thamen-bhai/ai`)

স্থির নিয়ম উদ্দেশ্য বোঝে না: আড়ালে করা অপমান, ব্যঙ্গ, হুমকি, একদম নতুন slang, বা মাঝপথে থেমে যাওয়া গালি। `createHybridFilter` আগে আপনার Filter চালায়। নিয়মে যা block হয়নি, তা নিয়ে একটি **Judge**-কে (একটি LLM, বা আপনার নিজের ফাংশন) জিজ্ঞেস করে, আর একটি **Verdict** ফেরত দেয়।

<a id="ai-setup"></a>

### $0 সেটআপ, তিন ধাপে

**১. বিনামূল্যের দুটি key নিন। কোনোটিতেই ক্রেডিট কার্ড লাগে না।**

| Provider | কোথায় | ভূমিকা |
|---|---|---|
| Google AI Studio | [aistudio.google.com](https://aistudio.google.com/) → Get API key | মূল Judge: `gemini-3.5-flash-lite` |
| Groq Console | [console.groq.com/keys](https://console.groq.com/keys) → Create API key | fallback Judge: `openai/gpt-oss-20b` |

**২. key দুটি `.env`-এ রাখুন** (আর `.env` git-এ তুলবেন না):

```sh
GEMINI_API_KEY=your-gemini-key
GROQ_API_KEY=your-groq-key
```

**৩. hybrid Filter একবার তৈরি করুন:**

```ts
import { createFilter } from 'thamen-bhai';
import { createHybridFilter, gemini, groq } from 'thamen-bhai/ai';

const hybrid = createHybridFilter({
  filter: createFilter(),
  // fallback chain: আগে Gemini; ব্যর্থ বা rate-limited হলে Groq।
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
//   confidence: number,        // 0 থেকে 1
//   category?: 'insult' | 'harassment' | 'threat' | …,
//   severity?: 'mild' | 'moderate' | 'severe',
//   reason: string,            // ছোট ব্যাখ্যা; নিয়ম বা Judge-এর দেওয়া
//   source: 'rules' | 'ai',
//   matches: Match[],          // স্তর ১-এর Match
//   degraded?: 'timeout' | 'rate-limited' | 'error' | 'invalid-response' | 'circuit-open',
//   cached?: boolean,
//   judge?: string,            // যেমন 'gemini:gemini-3.5-flash-lite'
// }
```

Groq-এর `openai/gpt-oss-120b` বিকল্প fallback হিসেবে চলে। Groq-এর `openai/gpt-oss-safeguard-20b` নিজের লেখা নীতি মেনে চলা একটি safety model, কিন্তু বিনামূল্যের tier-এ মিনিটে মাত্র ৩টি request চলে, তাই এটি শুধু তুলনার জন্য eval-এ আছে। বিনামূল্যের tier-এর সীমা বদলায়, আর account ভেদে আলাদা হয়; নিজের console-এ দেখে নিন। লাইব্রেরিতে কোনো model আগে থেকে ঠিক করা নেই, আপনাকেই নাম দিতে হয়। নিজের ট্রাফিকে [eval harness](eval/README.md) দিয়ে যাচাই করুন।

**নিজের সার্ভারে চালাতে চাইলে।** Ollama বা vLLM-এর মতো যেকোনো OpenAI-compatible সার্ভার চলে। কোনো key আপনার মেশিনের বাইরে যায় না:

```ts
import { createFilter } from 'thamen-bhai';
import { createHybridFilter, openAICompatible } from 'thamen-bhai/ai';

const hybrid = createHybridFilter({
  filter: createFilter(),
  judge: openAICompatible({
    name: 'ollama',
    baseUrl: 'http://localhost:11434/v1',  // শেষে '/chat/completions' যোগ হয়
    model: 'llama3.1:8b',                  // আপনার pull করা যেকোনো model
  }),
  timeoutMs: 10_000,                       // লোকাল model hosted model-এর চেয়ে ধীর
});
```

আপনার সার্ভার JSON schema না মানলে `responseFormat: 'json_object'` যোগ করুন।

<a id="how-verdict"></a>

### Verdict যেভাবে তৈরি হয়

1. **moderate বা severe Match হলে block**, `source: 'rules'`, AI-কে ডাকা হয় না। কোনো Judge-এর উত্তর এটা উল্টাতে পারে না। তাই prompt injection বড়জোর এমন লেখা allow করাতে পারে, যা নিয়ম আগেই পাস করিয়েছে।
2. বাকি সব Judge-এর কাছে যায়। **mild Match** ইঙ্গিত (hint) হিসেবে সঙ্গে যায়, আর Judge সেগুলো আপনার `context` অনুযায়ী পড়ে: `shala` আড্ডা কি না, `gu er moto khabar` খাবারের সমালোচনা কি না, নাকি গালি।
3. Judge-এর confidence `thresholds` অনুযায়ী Action হয়: 0.8 বা বেশি হলে `block`, 0.5 বা বেশি হলে `review`, নইলে `allow`। যে লেখা Judge-কে নির্দেশ দিতে চায়, তা অন্তত `review`-এ যায়।
4. **কোনো Judge উত্তর না দিলে** (timeout, rate limit, বিভ্রাট, ভুল উত্তর), `onJudgeError` সিদ্ধান্ত নেয়। ডিফল্ট `allow`, কারণ প্রথম স্তর লেখাটি আগেই পাস করিয়েছে। Verdict-এ `degraded` লেখা থাকে। এমন লেখা মানুষের কাছে পাঠাতে চাইলে `onJudgeError: 'review'` দিন।

<a id="ai-options"></a>

### অপশন

| অপশন | ডিফল্ট | অর্থ |
|---|---|---|
| `filter` | আবশ্যক | আপনার স্তর ১-এর Filter। AI স্তরে কোনো Lexicon নেই। |
| `judge` | আবশ্যক | একটি Judge, অথবা ক্রমানুসারে চেষ্টা করার জন্য Judge-এর array। |
| `context` | নেই | লেখাগুলো কোথায় আসে। আপনি লিখবেন, ব্যবহারকারী কখনো নয়: এটি system prompt-এ যায়। |
| `policy` | নেই | built-in নীতির সঙ্গে বাড়তি `{ allow?: string[], block?: string[] }` বুলেট। |
| `thresholds` | `{ block: 0.8, review: 0.5 }` | কোনো লঙ্ঘন block বা review করতে কতটা confidence লাগবে। |
| `timeoutMs` | `2500` | একটি check-এর সব Judge call-এর মোট সময়, retry-সহ। |
| `onJudgeError` | `'allow'` | কোনো Judge উত্তর না দিলে যে Action হবে। |
| `cache` | মেমরিতে, 500টি, 24 ঘণ্টা | `false`, `{ max, ttlMs }`, অথবা আপনার নিজের `{ get, set }` store (Redis, Workers KV)। |
| `maxAiChars` | `2000` | Judge-এর কাছে শুধু এতটুকু লেখা যায়। স্তর ১ সবসময় পুরোটা দেখে। |
| `circuitBreaker` | `{ failures: 5, cooldownMs: 30000 }` | পরপর এতগুলো check ব্যর্থ হলে cooldown-এর সময়টুকু Judge-কে ডাকা হয় না। |

`hybrid.check(text, { signal, context })` একটি `AbortSignal` নেয় (যেমন client চলে গেলে অপেক্ষা থামাতে), আর এই call-এর জন্য আলাদা `context`, যা Filter-এর `context`-এর জায়গা নেয়।

<a id="judges"></a>

### Judge

- `gemini({ apiKey, model })` Gemini API ডাকে।
- `openAICompatible({ baseUrl, apiKey?, model })` যেকোনো Chat Completions API-র সঙ্গে চলে, নিজের সার্ভারে চালানো model-এর জন্য Ollama ও vLLM-সহ।
- `groq`, `openrouter` ও `openai` এরই preset।
- `customJudge(id, fn)` আপনার নিজের ফাংশনকে Judge বানায়।

প্রতিটি adapter একটি `fetch` অপশন নেয়। কোনো model JSON schema না মানলে `responseFormat: 'json_object'` দিন।

**ব্যর্থতা সামলানো।**
- পুরো chain-এর জন্য একটাই timeout বাজেট।
- rate-limited বা ব্যর্থ provider-কে একবার আবার চেষ্টা করা হয়, যদি তার `Retry-After` বাজেটে আঁটে; তারপর পরের Judge।
- circuit breaker একটি বন্ধ provider-কে প্রতি request-এ দেরি বাড়াতে দেয় না।
- একই সময়ে একই লেখার check একটি call-ই ভাগ করে নেয়।
- লেখা, context ও Judge-এর hash ধরে উত্তর cache হয়, তাই একই লেখা আবার এলে খরচ নেই।

**নিরাপত্তা।**
- **API key সার্ভারেই রাখুন।** key-সহ hybrid Filter কখনো ব্রাউজারে পাঠাবেন না।
- ব্যবহারকারীর লেখা কখনো system prompt-এ যায় না। এটি প্রতি request-এ বদলানো random চিহ্নের মাঝে থাকে, আর Judge-এর উত্তরে সেই চিহ্ন ফেরত দিতে হয়।
- উত্তরকে কঠোর JSON schema মানতে হয়; না মানলে সেটি `invalid-response`।
- `context` ও `policy` বিশ্বস্ত ইনপুট: ব্যবহারকারীর দেওয়া কিছু দিয়ে এগুলো বানাবেন না।

`fetch` ও `crypto.subtle` যেখানে আছে, AI স্তর সেখানেই চলে: Node ≥ 20, Bun, Deno, Cloudflare Workers ও ব্রাউজার। কোনো dependency যোগ হয় না। যে অ্যাপ `thamen-bhai/ai` import করে না, তার bundle-এ এর কিছুই যায় না, আর synchronous `check`, `find` ও `clean` কখনো নেটওয়ার্কে যায় না। নকশার বিস্তারিত [ADR-0006](docs/adr/0006-optional-ai-judge-escalates-only.md)-এ।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="wiring"></a>

## আপনার প্রজেক্টে যুক্ত করা

চারটি কপি-পেস্ট রেসিপি। প্রতিটিতে Filter একবার তৈরি হয়, তারপর প্রতি request-এ সেটাই ব্যবহার হয়।

<a id="recipe-singleton"></a>

### ১. একটি shared singleton (`lib/moderation.ts`)

`createFilter` Lexicon-এর সব প্রস্তুতি সারে, আর `createHybridFilter` cache ও circuit breaker ধরে রাখে। দুটোই প্রতি process-এ একবার তৈরি করে সব জায়গায় import করুন:

```ts
// lib/moderation.ts
import { createFilter } from 'thamen-bhai';
import { createHybridFilter, gemini, groq } from 'thamen-bhai/ai';

const { GEMINI_API_KEY, GROQ_API_KEY } = process.env;
if (!GEMINI_API_KEY || !GROQ_API_KEY) {
  throw new Error('Set GEMINI_API_KEY and GROQ_API_KEY');
}

/** স্তর ১: sync, অফলাইন। যেখানে AI লাগে না, সেখানে শুধু এটাই ব্যবহার করুন। */
export const filter = createFilter();

/** স্তর ১ + স্তর ২: একটি Verdict ফেরত দেয়। */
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

<a id="recipe-express"></a>

### ২. Express / Node.js API route

প্রতিটি Action-এর আলাদা ফল: `block` হলে ফিরিয়ে দেওয়া হয়, `review` হলে audit রেকর্ডসহ moderator-এর জন্য জমা থাকে, আর `allow` হলে প্রকাশ হয়।

```ts
// server.ts
import express from 'express';
import { moderation } from './lib/moderation';
import { db } from './db'; // আপনার data layer

const app = express();
app.use(express.json({ limit: '16kb' })); // ইনপুটের সীমা আপনি ঠিক করুন

app.post('/reviews', async (req, res) => {
  const text: unknown = req.body?.text;
  if (typeof text !== 'string' || text.trim() === '') {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  const verdict = await moderation.check(text);
  const audit = {
    source: verdict.source,         // 'rules' বা 'ai'
    category: verdict.category,
    confidence: verdict.confidence,
    reason: verdict.reason,
    judge: verdict.judge,           // কোন Judge উত্তর দিয়েছে
    degraded: verdict.degraded,     // কোনো Judge উত্তর না দিলে থাকে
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

provider ব্যর্থ হলে `moderation.check` reject করে না: একটি `degraded` Verdict ফেরত দেয়। শুধু ইনপুট string না হলে, বা `signal` abort হলে reject করে। false positive মাপতে চাইলে block-এর `audit`-ও log করুন।

<a id="recipe-nextjs"></a>

### ৩. Next.js (client ও server আলাদা)

স্তর ১ synchronous ও অফলাইন, তাই ব্যবহারকারী লেখার সময়ই ব্রাউজারে চালিয়ে সঙ্গে সঙ্গে জানানো যায়। Judge চলে শুধু সার্ভারে, তাই API key কখনো ব্রাউজারে পৌঁছায় না।

```tsx
// app/reviews/review-form.tsx
'use client';
import { type FormEvent, useState } from 'react';
import { check } from 'thamen-bhai';

export function ReviewForm() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const hasProfanity = check(text); // sync, এক মিলিসেকেন্ডের কম: প্রতি keystroke-এ চলতে পারে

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
import { moderation } from '@/lib/moderation'; // সেই ফাইলের শুরুতে `import 'server-only';` দিন

export async function POST(request: Request) {
  const { text } = await request.json();
  if (typeof text !== 'string' || text.trim() === '') {
    return Response.json({ error: 'text is required' }, { status: 400 });
  }

  // client চলে গেলে অপেক্ষা থামান।
  const verdict = await moderation.check(text, { signal: request.signal });
  if (verdict.action === 'block') {
    return Response.json({ error: 'This review breaks our community guidelines.' }, { status: 400 });
  }
  const status = verdict.action === 'review' ? 'pending_review' : 'published';
  // await db.reviews.insert({ text, status, moderation: { source: verdict.source, … } });
  return Response.json({ status }, { status: verdict.action === 'review' ? 202 : 201 });
}
```

- client-এর check শুধু ব্যবহারকারীর সুবিধার জন্য। যে কেউ এটা এড়িয়ে যেতে পারে, তাই চূড়ান্ত সিদ্ধান্ত সবসময় সার্ভারের।
- key রাখুন `GEMINI_API_KEY` ও `GROQ_API_KEY`-এ, কখনো `NEXT_PUBLIC_*`-এ নয়। আর `lib/moderation.ts` শুধু সার্ভারের কোড থেকে import করুন। Server Action-ও একইভাবে চলে: `'use server'`, তারপর `await moderation.check(text)`।
- মূল entry চারটি Lexicon-ই client-এর bundle-এ নিয়ে যায়। client bundle ছোট রাখতে `thamen-bhai/core`-এর `createFilter` শুধু দরকারি Language module দিয়ে ব্যবহার করুন ([Subpath import](#subpaths) দেখুন)।

<a id="recipe-workers"></a>

### ৪. Edge / Cloudflare Workers, KV cache-সহ

Workers-এ `process.env` নেই: secret প্রতি request-এর সঙ্গে `env`-এ আসে। প্রথম request-এ hybrid Filter তৈরি করে isolate যতক্ষণ আছে ততক্ষণ রাখুন। Workers KV cache সব isolate-এ Judge-এর উত্তর ভাগ করে, তাই একই লেখা সারা পৃথিবীতে একটিই AI call খরচ করে।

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
  VERDICTS: KVNamespace;  // wrangler.toml-এ একটি KV binding
}

function kvCache(kv: KVNamespace): VerdictCache {
  return {
    async get(key) {
      return (await kv.get<CachedJudgement>(key, 'json')) ?? undefined;
    },
    async set(key, value, ttlMs) {
      // KV-তে TTL অন্তত 60 সেকেন্ড হতে হয়।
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

cache-এর শুধু `get` ও `set` লাগে; দুটোই sync বা async হতে পারে। আপনার store-এর error উপেক্ষা করা হয়, তাই cache বন্ধ থাকলেও check আটকায় না। Redis-এ (`node-redis`) একই store:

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

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="eval"></a>

## Eval ও পারফরম্যান্স

**স্তর ১।** লেখা যত লম্বা, সময় সেই অনুপাতেই বাড়ে; CI ১,০০,০০০ অক্ষর পর্যন্ত লেখায় এটা যাচাই করে। সাধারণ লেখায় একটি check এক মিলিসেকেন্ডেরও অনেক কম সময় নেয়: বাংলা, বাংলিশ ও ইংরেজি মেশানো ১,০০০ অক্ষরে, প্যাকেজের Lexicon-সহ, গড়ে প্রায় 0.7 ms (`npm run bench`)।

**স্তর ২।** v0.2.0-এর live eval-এ বাংলা, বাংলিশ, হিংলিশ, ইংরেজি ও মিশ্র লেখার 111টি case পুরো hybrid Filter দিয়ে চালানো হয়েছে, সুপারিশ করা chain `gemini-3.5-flash-lite` → `groq:openai/gpt-oss-20b` দিয়ে:

| মাপকাঠি | ফল |
|---|---|
| স্পষ্ট গালি ধরা পড়েছে (`block` লেবেলের case, flagged) | **100%** (41 / 41) |
| Flagged precision (`review` বা `block`) | **96.8%** |
| Flagged recall | **93.8%** |
| Latency p50 / p95 (Judge call) | **913 ms** / **1361 ms** |
| Degraded Verdict | **0** |

seed লেবেলগুলো এখনো মাতৃভাষী মানুষের পর্যালোচনার অপেক্ষায়, আর আপনার ট্রাফিক eval-এর মতো নয়। Verdict কার্যকর করার আগে নিজের case দিয়ে [eval harness](eval/README.md) চালান।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="runtimes"></a>

## Runtime

| Runtime | অবস্থা |
|---|---|
| Node.js ≥ 20 | CI-তে 20, 22 ও 24-এ ESM ও CJS দুটোই টেস্ট হয় |
| Bun | CI-তে প্যাক করা tarball দিয়ে smoke test |
| Deno | CI-তে প্যাক করা tarball দিয়ে smoke test |
| Cloudflare Workers | CI-তে workerd-এ প্যাক করা tarball দিয়ে smoke test |
| Vercel Edge, আধুনিক ব্রাউজার | সমর্থিত: সাধারণ ES2020, কোনো Node API বা `Intl.Segmenter` লাগে না |

smoke test-এ AI স্তরও চলে, একটি অফলাইন `fetch` দিয়ে, যা আসল `Response` ফেরত দেয়।

<a id="errors"></a>

## লেখার আকার ও ত্রুটি (error)

লেখা যত লম্বা, সময় সেই অনুপাতেই বাড়ে; CI ১,০০,০০০ অক্ষর পর্যন্ত লেখায় এটা যাচাই করে। তাই লাইব্রেরি লেখার আকারে **কোনো সীমা দেয় না**। যেকোনো request body-র মতো, নিজের প্ল্যাটফর্মের জন্য সীমা নিজেই ঠিক করুন।

AI স্তর Judge-এর কাছে সর্বোচ্চ `maxAiChars` অক্ষর পাঠায়।

ইনপুট string না হলে `check`, `find` ও `clean` `TypeError` ছোড়ে। খালি string দিলে যথাক্রমে `false`, `[]` ও `''` ফেরত আসে। অজানা ভাষা, ভুল Severity বা Category, খালি Root, অথবা বাক্যাংশ বা খুব ছোট Embedded Entry পেলে `createFilter` `TypeError` ছোড়ে।

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>

<a id="contributing"></a>

## অবদান রাখুন

Lexicon-এ মাতৃভাষী মানুষের সাহায্য দরকার। সাহায্য করার সবচেয়ে সহজ উপায়:

- [False positive জানান](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=false_positive.yml): নির্দোষ লেখা ভুল করে ধরা পড়লে।
- [Lexicon পরিবর্তনের অনুরোধ করুন](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=lexicon_request.yml): কোনো শব্দ বাদ পড়লে, বা Severity বা Category ভুল হলে।
- [Bug জানান](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=bug_report.yml)।

সেটআপ, ফিক্সচার ও False-positive Suite-এর শর্ত, আর লাইসেন্সের নীতির জন্য [CONTRIBUTING.md](CONTRIBUTING.md) দেখুন: Lexicon মৌলিক কাজ, অন্য কোনো তালিকা থেকে কপি করা নয়। নিরাপত্তা-সংক্রান্ত সমস্যা গোপনে জানান, [SECURITY.md](SECURITY.md)-এ যেভাবে বলা আছে। রিলিজ নোট আছে [CHANGELOG.md](CHANGELOG.md)-এ।

<a id="license"></a>

## লাইসেন্স

[MIT](LICENSE)

<p align="right">(<a href="#readme-top">ওপরে ফিরুন</a>)</p>
