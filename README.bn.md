# thamen-bhai

[Read in English (README.md)](README.md)

> **সতর্কতা:** এই README, `src/lexicon/` ফোল্ডারের Lexicon এবং টেস্ট ফিক্সচারে বাংলা, ইংরেজি ও বাংলিশ গালি ও অপমানসূচক শব্দ আছে। লাইব্রেরি যাতে এগুলো ধরতে পারে, সেজন্যই এগুলো রাখা হয়েছে।

thamen-bhai (থামেন ভাই) **বাংলা**, **ইংরেজি** ও **বাংলিশ** লেখায় গালি ও অপমানসূচক শব্দ (slur) খুঁজে বের করে। একই বাক্যে তিন ভাষা মিশে থাকলেও কাজ করে। প্রতিটি Match-এর অবস্থান, Severity (তীব্রতা) ও Category (ধরন) জানায়, আর চাইলে শব্দগুলো ঢেকে (mask) দেয়।

- কোনো runtime dependency নেই। TypeScript-এ লেখা, ESM ও CJS দুটোই আছে।
- Node ≥ 20, Bun, Deno, Cloudflare Workers, Vercel Edge ও আধুনিক ব্রাউজারে চলে। `Intl.Segmenter` লাগে না।
- সাধারণ ফাঁকি ধরে: `f*ck`, `sh1t`, `fuuuck`, `b.a.l.e.r`, `মা গি`, সিরিলিক দেখতে-একই অক্ষর, অদৃশ্য (zero-width) অক্ষর, আর `মাগির` বা `magigula`-র মতো বাংলা ও বাংলিশ প্রত্যয়।
- Scunthorpe সমস্যা এড়ায়: ছোট Root শুধু পুরো শব্দ হিসেবে মেলে, তাই `global`, `Iqbal` বা `balcony`-র ভেতরে `bal` কখনো ধরা পড়ে না।
- লেখা যত লম্বা, সময় ঠিক সেই অনুপাতে (linear) বাড়ে।

শুধু গালি ও slur এর আওতায়। ফোন নম্বর বা ইমেইল, স্প্যাম লিংক, হুমকি ও sentiment এর বাইরে।

## ইনস্টল

```sh
npm install thamen-bhai
```

## দ্রুত শুরু

```ts
import { check, find, clean } from 'thamen-bhai';

check('what the f*ck');                        // true
check('Global herbal balcony in Scunthorpe');  // false

find('oi shala, ki korsis?');
// [{ start: 3, end: 8, text: 'shala', root: 'shala', lang: 'banglish',
//    severity: 'mild', category: 'insult' }]

clean('tor baler kotha');  // 'tor ***** kotha'
clean('ওই খানকি');          // 'ওই ***'
```

`check`, `find` ও `clean` তিনটি ভাষা চালু রাখা একটি ডিফল্ট Filter ব্যবহার করে। প্রথমবার ডাকলে Filter তৈরি হয়, তারপর সেটাই আবার ব্যবহার হয়। তাই শুধু import করলে খরচ প্রায় নেই, Workers-এর cold start-এও।

### নিজের Filter

`createFilter` একটি অপরিবর্তনীয় (immutable) Filter তৈরি করে। Lexicon-এর সব প্রস্তুতি এখানেই হয়, তাই একবার তৈরি করে বারবার ব্যবহার করুন।

```ts
import { createFilter } from 'thamen-bhai';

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

### ছোট bundle: subpath import

প্রতিটি ভাষার module আলাদা subpath-এ আছে। `thamen-bhai/core` আর শুধু দরকারি ভাষাগুলো import করলে bundler বাকিগুলো, Lexicon ও নিয়মসহ, বাদ দিয়ে দেয়:

```ts
import { createFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';
import { bn } from 'thamen-bhai/bn';

const filter = createFilter({ languages: [en, bn] });  // string নয়, module
filter.find('what the fuck, খানকি, khanki');
// 'fuck' (en) আর 'খানকি' (bn); বাংলিশ 'khanki' দেখা হয় না
```

> **Bundle-এর আকার বনাম runtime-এ বন্ধ করা।** মূল entry-তে `createFilter({ languages: ['en'] })` লিখলে `bn` ও `banglish` runtime-এ বন্ধ থাকে, কিন্তু **আপনার bundle-এ থেকেই যায়**। bundle ছোট করার একমাত্র উপায় উপরের subpath API। মূল entry সহজ পথ; আকার নিয়ে যাদের চিন্তা, তারা `thamen-bhai/core` বেছে নিন।

## ভাষা

এখানে ভাষা (Language) মানে লিপি আর মেলানোর নিয়মের একটি সেট, শব্দটি কোন ভাষা থেকে এসেছে তা নয়।

| `lang` | লেখা | নিয়ম |
|---|---|---|
| `en` | লাতিন লিপি | ইংরেজি প্রত্যয় (`-ing`, `-ed`, `-er`, `-s`, …), কোনো folding নেই |
| `banglish` | লাতিন লিপিতে লেখা বাংলা | Phonetic Folding (`sh`/`s`, `kh`/`k`, `bh`/`v`, `aa`/`a`, …) আর লাতিন শব্দে বাংলা প্রত্যয় (`-er`, `-gula`, `-ta`, …) |
| `bn` | বাংলা লিপি | Bangla Folding (`ি`/`ী`, `শ`/`ষ`/`স`, `ন`/`ণ`, …) আর বাংলা প্রত্যয় (`-ের`, `-গুলো`, `-টা`, …) |

যে ভাষার নিয়মে শব্দটি ধরা পড়ে, শব্দটি সেই ভাষার। তাই `ফাক` (বাংলা লিপিতে ইংরেজি শব্দ) একটি `bn` Match, আর `en` বন্ধ থাকলেও ধরা পড়ে। লাতিন লিপির শব্দ `en` ও `banglish` দুই নিয়মেই যাচাই হয়; দুটোই একই অংশে মিললে `en` জেতে।

## Match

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

`find` এমন Match ফেরত দেয় যেগুলো একটি আরেকটির ওপর পড়ে না, `start` অনুযায়ী সাজানো। ওপরে-পড়া Match-এর মধ্যে লম্বাটি জেতে; তারপর বেশি Severity, তারপর কম Transformation, তারপর `banglish`-এর আগে `en`।

`find(text, { explain: true })` জানায় কোন normalized Candidate মিলেছে আর কোন Transformation-এ (`leet`, `wildcard`, `join-separated`, `phonetic-fold`, `suffix`, `embedded`, …):

```ts
find('ওই মাগির বাচ্চা', { explain: true })[0].explain;
// { candidate: 'মাগির', transformations: ['suffix'] }
```

### Severity (তীব্রতা)

| Severity | অর্থ | উদাহরণ |
|---|---|---|
| `mild` | অভদ্র, তবে আড্ডায় প্রচলিত | `damn`, `crap`, `shala`, `আবাল` |
| `moderate` | স্পষ্টভাবে অশ্লীল বা অপমানজনক | `shit`, `bitch`, `bal`, `হারামি` |
| `severe` | সবচেয়ে কড়া গালি, আর slur | `fuck`, `khanki`, `মাদারচোদ`, `malaun` |

`minSeverity` যে স্তর বেছে নেবেন, তার সমান বা ওপরের Entry রাখে।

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

অপশন:

```ts
clean('ওই খানকি', { keepFirst: true });             // 'ওই খা**' (প্রথম Cluster পুরোটা থাকে)
clean('what the fuck', { mask: '#' });              // 'what the ####'
clean('what the fuck', { replacer: (m) => `[${m.category}]` });  // 'what the [sexual]'
```

Match-এর বাইরের লেখা, আর তার বড়-ছোট হাতের অক্ষর, কখনো বদলায় না।

## লেখার আকার

লেখা যত লম্বা, সময় সেই অনুপাতেই বাড়ে; CI ১,০০,০০০ অক্ষর পর্যন্ত লেখায় এটা যাচাই করে। তাই লাইব্রেরি লেখার আকারে **কোনো সীমা দেয় না**। যেকোনো request body-র মতো, নিজের প্ল্যাটফর্মের জন্য সীমা নিজেই ঠিক করুন।

## ত্রুটি (error)

ইনপুট string না হলে `check`, `find` ও `clean` `TypeError` ছোড়ে। খালি string দিলে যথাক্রমে `false`, `[]` ও `''` ফেরত আসে। অজানা ভাষা, ভুল Severity বা Category, খালি Root, অথবা বাক্যাংশ বা খুব ছোট Embedded Entry পেলে `createFilter` `TypeError` ছোড়ে।

## অবদান রাখুন

Lexicon-গুলো শুরুর তালিকা মাত্র, মাতৃভাষী মানুষের সাহায্য দরকার। Entry যোগ করার নিয়ম, ফিক্সচার ও False-positive Suite-এর শর্ত, আর লাইসেন্সের নীতির জন্য [CONTRIBUTING.md](CONTRIBUTING.md) দেখুন: Lexicon মৌলিক কাজ, অন্য কোনো তালিকা থেকে কপি করা নয়।

## লাইসেন্স

[MIT](LICENSE)
