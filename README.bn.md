# thamen-bhai

**বাংলা, বাংলিশ ও ইংরেজি লেখার জন্য গালি ও slur ফিল্টার। এক বাক্যে তিন ভাষা মিশে থাকলেও কাজ করে।**

[English](README.md) | বাংলা

[![npm version](https://img.shields.io/npm/v/thamen-bhai.svg)](https://www.npmjs.com/package/thamen-bhai)
[![CI](https://github.com/ABDULLAH-SWR/thamen-bhai/actions/workflows/ci.yml/badge.svg)](https://github.com/ABDULLAH-SWR/thamen-bhai/actions/workflows/ci.yml)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![TypeScript](https://img.shields.io/badge/types-TypeScript-3178c6.svg)](https://www.typescriptlang.org/)
[![MIT license](https://img.shields.io/npm/l/thamen-bhai.svg)](LICENSE)

> **সতর্কতা:** এই README, `src/lexicon/` ফোল্ডারের Lexicon এবং টেস্ট ফিক্সচারে বাংলা, ইংরেজি ও বাংলিশ গালি ও অপমানসূচক শব্দ আছে। লাইব্রেরি যাতে এগুলো ধরতে পারে, সেজন্যই এগুলো রাখা হয়েছে।

thamen-bhai (থামেন ভাই) চ্যাট মেসেজ, কমেন্ট ও ইউজারনেমে গালি ও অপমানসূচক শব্দ (slur) খুঁজে বের করে। প্রতিটি Match-এর অবস্থান, Severity (তীব্রতা) ও Category (ধরন) জানায়, আর চাইলে শব্দগুলো ঢেকে (mask) দেয়।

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

// বাংলা
clean('ওই কুত্তির বাচ্চা');                       // 'ওই *** বাচ্চা'
check('কুটির শিল্প');                            // false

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

## কেন thamen-bhai?

- **মানুষ আসলে যেভাবে বাংলা লেখে, সেভাবেই তৈরি।** বাংলিশের কোনো নির্দিষ্ট বানান নেই, তাই Phonetic Folding `shala`, `sala` ও `shaala`-কে একই শব্দ ধরে। Bangla Folding `মাগি` ও `মাগী`-কে একই শব্দ ধরে। বাংলা ও বাংলিশ প্রত্যয় বাদ দিয়ে মেলায়, তাই `magi` দিয়ে `magigula` আর `মাগি` দিয়ে `মাগির`-ও ধরা পড়ে।
- **প্রচলিত ফাঁকি ধরে:** `f*ck`, `sh1t`, `fuuuck`, `b.a.l.e.r`, `মা গি`, `খ.া.ন.কি`, লাতিন অক্ষরে accent ও Zalgo চিহ্ন (`fück`, `f̸u̸c̸k̸`), সিরিলিক দেখতে-একই অক্ষর আর অদৃশ্য (zero-width) অক্ষর।
- **ভুল ধরা (false positive) ঠেকানোর ব্যবস্থা।** ছোট Root শুধু পুরো শব্দ হিসেবে মেলে, তাই `global`, `Iqbal` বা `balcony`-র ভেতরে `bal` কখনো ধরা পড়ে না। দুই লিপিতে জেলা, নাম, খাবার ও প্রতিদিনের শব্দ নিয়ে একটি False-positive Suite CI-তে চলে, যেখানে `maggi`, `kuti kuti`, `kutir shilpo` ও `নেড়ে`-র মতো ফাঁদ আছে। নতুন Embedded Entry-তে একজন reviewer-এর অনুমোদন লাগে।
- **কেন মিলল, তা জানায়।** `find(text, { explain: true })` দেখায় কোন normalized Candidate মিলেছে আর কোন Transformation-এ।
- **কোনো runtime dependency নেই।** ESM ও CJS, TypeScript type সঙ্গেই আছে, `sideEffects: false`, npm provenance-সহ প্রকাশিত।
- **Subpath দিয়ে ছোট bundle।** শুধু দরকারি ভাষাগুলো import করুন, বাকিগুলো bundler বাদ দিয়ে দেয়।
- **সব জায়গায় চলে।** Node ≥ 20, Bun, Deno, Cloudflare Workers, Vercel Edge ও আধুনিক ব্রাউজার। `Intl.Segmenter` লাগে না।
- **Linear সময়, ইনপুটে সীমা নেই।** লেখা যত লম্বা, সময় ঠিক সেই অনুপাতে বাড়ে।

শুধু গালি ও slur এর আওতায়। ফোন নম্বর বা ইমেইল, স্প্যাম লিংক, হুমকি ও sentiment এর বাইরে।

## API

| ফাংশন | ফেরত দেয় |
|---|---|
| `check(text)` | লেখায় অন্তত একটি Match থাকলে `true` |
| `find(text, { explain? })` | `Match[]`, `start` অনুযায়ী সাজানো, একটি আরেকটির ওপর পড়ে না |
| `clean(text, { mask?, keepFirst?, replacer? })` | সব Match ঢাকা লেখা |
| `createFilter(options?)` | নিজস্ব `check`, `find` ও `clean`-সহ একটি অপরিবর্তনীয় (immutable) `Filter` |

ওপরের `check`, `find` ও `clean` তিনটি ভাষা চালু রাখা একটি ডিফল্ট Filter ব্যবহার করে। প্রথমবার ডাকলে Filter তৈরি হয়, তারপর সেটাই আবার ব্যবহার হয়। তাই শুধু import করলে খরচ প্রায় নেই, Workers-এর cold start-এও।

### `createFilter(options)`

Lexicon-এর সব প্রস্তুতি `createFilter`-এ হয়। তাই প্রতিটি Filter একবার তৈরি করে বারবার ব্যবহার করুন।

```ts
const filter = createFilter({
  languages: ['en', 'bn'],           // ডিফল্ট: তিনটিই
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
| `languages` | `['en', 'bn', 'banglish']` | কোন ভাষাগুলো যাচাই হবে। Subpath API-তে string নয়, Language module। |
| `minSeverity` | `'mild'` | এই Severity বা তার ওপরের Entry রাখে। |
| `categories` | পাঁচটিই | শুধু এই Category-গুলো রাখে। |
| `exclude` | `[]` | যে built-in Root বাদ যাবে। |
| `extraWords` | `{}` | প্রতিটি ভাষার জন্য আপনার নিজের Entry: `{ root, severity, category, variants?, embedded?, suffixes? }`। built-in Entry-র মতোই folding ও প্রত্যয়ের নিয়ম পায়। |
| `extraAllow` | `[]` | যে শব্দের ভেতরের সব Match বাতিল হবে। |

### `Match`

```ts
interface Match {
  start: number;      // আপনার মূল লেখায় UTF-16 index
  end: number;        // exclusive: text.slice(start, end) === match.text
  text: string;
  root: string;       // Lexicon-এ যেভাবে লেখা, Entry-র সেই Root
  lang: 'bn' | 'en' | 'banglish';
  severity: 'mild' | 'moderate' | 'severe';
  category: 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily';
  explain?: { candidate: string; transformations: Transformation[] };
}
```

ওপরে-পড়া Match-এর মধ্যে লম্বাটি জেতে; তারপর বেশি Severity, তারপর কম Transformation, তারপর `banglish`-এর আগে `en`।

`explain` জানায় কোন Transformation-এ Match হয়েছে: `lookalike`, `stretch`, `leet`, `strip-symbols`, `wildcard`, `join-separated`, `phonetic-fold`, `bangla-fold`, `suffix` ও `embedded`।

```ts
find('ওই মাগির বাচ্চা', { explain: true })[0].explain;
// { candidate: 'মাগির', transformations: ['suffix'] }
```

সব type (`Match`, `Filter`, `FilterOptions`, `Entry`, `Severity`, `Category`, `LangId`, …) প্যাকেজ থেকেই export করা।

## Subpath import

| Import | যা আছে |
|---|---|
| `thamen-bhai` | তিন ভাষাসহ `check`, `find`, `clean`, `createFilter` |
| `thamen-bhai/core` | শুধু `createFilter`, কোনো Lexicon নেই |
| `thamen-bhai/bn` | `bn` Language module: বাংলা লিপি |
| `thamen-bhai/banglish` | `banglish` Language module: লাতিন লিপিতে বাংলা |
| `thamen-bhai/en` | `en` Language module: ইংরেজি |

সবচেয়ে ছোট bundle-এর জন্য `thamen-bhai/core` import করে শুধু দরকারি Language module দিন:

```ts
import { createFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';
import { bn } from 'thamen-bhai/bn';

const filter = createFilter({ languages: [en, bn] });  // string নয়, module
filter.find('what the fuck, খানকি, khanki');
// 'fuck' (en) আর 'খানকি' (bn); বাংলিশ 'khanki' দেখা হয় না
```

> **Bundle-এর আকার বনাম runtime-এ বন্ধ করা।** মূল entry-তে `createFilter({ languages: ['en'] })` লিখলে `bn` ও `banglish` runtime-এ বন্ধ থাকে, কিন্তু **আপনার bundle-এ থেকেই যায়**। bundle ছোট করার একমাত্র উপায় subpath API।

প্রতিটি entry point `import` ও `require` দুভাবেই চলে।

## ভাষা

এখানে ভাষা (Language) মানে লিপি আর মেলানোর নিয়মের একটি সেট, শব্দটি কোন ভাষা থেকে এসেছে তা নয়।

| `lang` | লেখা | নিয়ম |
|---|---|---|
| `en` | লাতিন লিপি | ইংরেজি প্রত্যয় (`-ing`, `-ed`, `-er`, `-s`, …), কোনো folding নেই |
| `banglish` | লাতিন লিপিতে লেখা বাংলা | Phonetic Folding (`sh`/`s`, `kh`/`k`, `bh`/`v`, `aa`/`a`, …) আর লাতিন শব্দে বাংলা প্রত্যয় (`-er`, `-gula`, `-ta`, …) |
| `bn` | বাংলা লিপি | Bangla Folding (`ি`/`ী`, `শ`/`ষ`/`স`, `ন`/`ণ`, …) আর বাংলা প্রত্যয় (`-ের`, `-গুলো`, `-টা`, …) |

যে ভাষার নিয়মে শব্দটি ধরা পড়ে, শব্দটি সেই ভাষার। তাই `ফাক` (বাংলা লিপিতে ইংরেজি শব্দ) একটি `bn` Match, আর `en` বন্ধ থাকলেও ধরা পড়ে। লাতিন লিপির শব্দ `en` ও `banglish` দুই নিয়মেই যাচাই হয়; দুটোই একই অংশে মিললে `en` জেতে।

### Severity (তীব্রতা)

| Severity | অর্থ | উদাহরণ |
|---|---|---|
| `mild` | অভদ্র, তবে আড্ডায় প্রচলিত | `damn`, `crap`, `shala`, `আবাল` |
| `moderate` | স্পষ্টভাবে অশ্লীল বা অপমানজনক | `shit`, `bitch`, `bal`, `হারামি` |
| `severe` | সবচেয়ে কড়া গালি, আর slur | `fuck`, `khanki`, `মাদারচোদ`, `malaun` |

### Category (ধরন)

| Category | যা পড়ে |
|---|---|
| `sexual` | যৌনক্রিয়া, যৌনাঙ্গ, আর গালি হিসেবে যৌনকর্মীদের বোঝানো শব্দ |
| `slur` | জাতিসত্তা, বর্ণ, ধর্ম, প্রতিবন্ধিতা, যৌনতা, লিঙ্গপরিচয় বা শ্রেণি নিয়ে আক্রমণ |
| `insult` | কোনো মানুষকে উদ্দেশ্য করে অপমান, `motherfucker` বা `khankir pola`-র মতো যুক্তশব্দসহ |
| `religious` | ধর্ম অবমাননা, আর গালি হিসেবে ব্যবহৃত ধর্মীয় শপথ (কোনো ধর্মের অনুসারীদের বিরুদ্ধে slur পড়ে `slur`-এ) |
| `bodily` | মলমূত্র ও শরীরের অঙ্গ নিয়ে অশ্লীল শব্দ |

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

## Runtime

| Runtime | অবস্থা |
|---|---|
| Node.js ≥ 20 | CI-তে 20, 22 ও 24-এ ESM ও CJS দুটোই টেস্ট হয় |
| Bun | CI-তে প্যাক করা tarball দিয়ে smoke test |
| Deno | CI-তে প্যাক করা tarball দিয়ে smoke test |
| Cloudflare Workers | CI-তে workerd-এ প্যাক করা tarball দিয়ে smoke test |
| Vercel Edge, আধুনিক ব্রাউজার | সমর্থিত: সাধারণ ES2020, কোনো Node API বা `Intl.Segmenter` লাগে না |

## লেখার আকার ও ত্রুটি (error)

লেখা যত লম্বা, সময় সেই অনুপাতেই বাড়ে; CI ১,০০,০০০ অক্ষর পর্যন্ত লেখায় এটা যাচাই করে। তাই লাইব্রেরি লেখার আকারে **কোনো সীমা দেয় না**। যেকোনো request body-র মতো, নিজের প্ল্যাটফর্মের জন্য সীমা নিজেই ঠিক করুন।

ইনপুট string না হলে `check`, `find` ও `clean` `TypeError` ছোড়ে। খালি string দিলে যথাক্রমে `false`, `[]` ও `''` ফেরত আসে। অজানা ভাষা, ভুল Severity বা Category, খালি Root, অথবা বাক্যাংশ বা খুব ছোট Embedded Entry পেলে `createFilter` `TypeError` ছোড়ে।

## অবদান রাখুন

Lexicon-এ মাতৃভাষী মানুষের সাহায্য দরকার। সাহায্য করার সবচেয়ে সহজ উপায়:

- [False positive জানান](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=false_positive.yml): নির্দোষ লেখা ভুল করে ধরা পড়লে।
- [Lexicon পরিবর্তনের অনুরোধ করুন](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=lexicon_request.yml): কোনো শব্দ বাদ পড়লে, বা Severity বা Category ভুল হলে।
- [Bug জানান](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=bug_report.yml)।

সেটআপ, ফিক্সচার ও False-positive Suite-এর শর্ত, আর লাইসেন্সের নীতির জন্য [CONTRIBUTING.md](CONTRIBUTING.md) দেখুন: Lexicon মৌলিক কাজ, অন্য কোনো তালিকা থেকে কপি করা নয়। নিরাপত্তা-সংক্রান্ত সমস্যা গোপনে জানান, [SECURITY.md](SECURITY.md)-এ যেভাবে বলা আছে। রিলিজ নোট আছে [CHANGELOG.md](CHANGELOG.md)-এ।

## লাইসেন্স

[MIT](LICENSE)
