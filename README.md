# thamen-bhai

[বাংলায় পড়ুন (README.bn.md)](README.bn.md)

> **Content warning:** this README, the Lexicons under `src/lexicon/` and the test fixtures contain profanity and slurs in Bangla, English and Banglish. They are there so the library can find them.

thamen-bhai ("stop it, brother") finds profanity and slurs in **Bangla**, **English** and **Banglish** text, including code-switched text that mixes all three in one sentence. It reports each Match with its position, Severity and Category, and it can mask them.

- Zero runtime dependencies, written in TypeScript, ships ESM and CJS.
- Runs on Node ≥ 20, Bun, Deno, Cloudflare Workers, Vercel Edge and modern browsers. It does not need `Intl.Segmenter`.
- Catches common evasions: `f*ck`, `sh1t`, `fuuuck`, `b.a.l.e.r`, `মা গি`, Cyrillic look-alike letters, zero-width characters, and Bangla and Banglish suffixes such as `মাগির` and `magigula`.
- Avoids the Scunthorpe problem: short Roots match whole words only, so `bal` never fires inside `global`, `Iqbal` or `balcony`.
- Matching time grows linearly with input length.

Scope is profanity and slurs only. Contact details, spam links, threats and sentiment are out of scope.

## Install

```sh
npm install thamen-bhai
```

## Quick start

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

`check`, `find` and `clean` use one default Filter with all three Languages on. It is built on the first call and then reused, so importing the package stays cheap on cold starts.

### Your own Filter

`createFilter` builds an immutable Filter. Build it once and reuse it: all Lexicon preprocessing happens here.

```ts
import { createFilter } from 'thamen-bhai';

const filter = createFilter({
  languages: ['en', 'bn'],           // default: all three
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

### Slim builds: subpath imports

Every Language module is its own subpath. Import `thamen-bhai/core` and only the Languages you need, and your bundler drops the rest, Lexicon and rules alike:

```ts
import { createFilter } from 'thamen-bhai/core';
import { en } from 'thamen-bhai/en';
import { bn } from 'thamen-bhai/bn';

const filter = createFilter({ languages: [en, bn] });  // modules, not strings
filter.find('what the fuck, খানকি, khanki');
// 'fuck' (en) and 'খানকি' (bn); the Banglish 'khanki' is not checked
```

> **Bundle size vs. runtime toggles.** `createFilter({ languages: ['en'] })` on the main entry switches `bn` and `banglish` off at runtime, but **they stay in your bundle**. Only the subpath API above makes the bundle smaller. The main entry is the easy path; size-sensitive apps opt into `thamen-bhai/core`.

## Languages

A Language is a script plus a set of matching rules, not the origin of a word.

| `lang` | Text | Rules |
|---|---|---|
| `en` | Latin script | English suffixes (`-ing`, `-ed`, `-er`, `-s`, …), no folding |
| `banglish` | Bangla written in Latin script | Phonetic Folding (`sh`/`s`, `kh`/`k`, `bh`/`v`, `aa`/`a`, …) and Bangla suffixes on Latin stems (`-er`, `-gula`, `-ta`, …) |
| `bn` | Bengali script | Bangla Folding (`ি`/`ী`, `শ`/`ষ`/`স`, `ন`/`ণ`, …) and Bangla suffixes (`-ের`, `-গুলো`, `-টা`, …) |

A word belongs to the Language whose rules catch it. So `ফাক` (English in Bengali script) is a `bn` Match, and it is still caught when `en` is off. Latin words go through both `en` and `banglish`; when both match the same text, the `en` Match wins.

## Matches

```ts
interface Match {
  start: number;      // UTF-16 index into your original text
  end: number;        // exclusive: text.slice(start, end) === match.text
  text: string;
  root: string;       // the Entry's Root as written in the Lexicon
  lang: 'bn' | 'en' | 'banglish';
  severity: 'mild' | 'moderate' | 'severe';
  category: 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily';
  explain?: { candidate: string; transformations: Transformation[] };
}
```

`find` returns Matches sorted by `start` that never overlap. When Matches overlap, the longest wins, then the higher Severity, then the one with fewer Transformations, then `en` before `banglish`.

`find(text, { explain: true })` adds the normalized Candidate that hit and the Transformations that produced it (`leet`, `wildcard`, `join-separated`, `phonetic-fold`, `suffix`, `embedded`, …):

```ts
find('ওই মাগির বাচ্চা', { explain: true })[0].explain;
// { candidate: 'মাগির', transformations: ['suffix'] }
```

### Severity

| Severity | Meaning | Examples |
|---|---|---|
| `mild` | Rude, but common in casual speech | `damn`, `crap`, `shala`, `আবাল` |
| `moderate` | Clearly vulgar or insulting | `shit`, `bitch`, `bal`, `হারামি` |
| `severe` | The strongest profanity, and slurs | `fuck`, `khanki`, `মাদারচোদ`, `malaun` |

`minSeverity` keeps Entries at or above the level you pick.

### Category

| Category | Covers |
|---|---|
| `sexual` | Sexual acts, genitals, and words for sex workers used as abuse |
| `slur` | Attacks on ethnicity, race, religion, disability, sexuality, gender identity or class |
| `insult` | Insults aimed at a person, including compounds such as `motherfucker` or `khankir pola` |
| `religious` | Blasphemy and religious oaths used as profanity (slurs against a religion's followers are `slur`) |
| `bodily` | Excretion and body parts used crudely |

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

Options:

```ts
clean('ওই খানকি', { keepFirst: true });             // 'ওই খা**' (the first Cluster stays whole)
clean('what the fuck', { mask: '#' });              // 'what the ####'
clean('what the fuck', { replacer: (m) => `[${m.category}]` });  // 'what the [sexual]'
```

Text outside Matches, and its casing, is never changed.

## Input size

Matching time grows linearly with input length, and CI checks this on inputs up to 100,000 characters. So the library sets **no input-size limit**. Choose your own limit for your platform, as you would for any request body.

## Errors

`check`, `find` and `clean` throw `TypeError` when the input is not a string. An empty string gives `false`, `[]` and `''`. `createFilter` throws `TypeError` for an unknown Language, an invalid Severity or Category, an Entry with an empty Root, or an Embedded Entry that is a phrase or too short.

## Contributing

The Lexicons are starter lists and need native speakers. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add an Entry, the fixture and False-positive Suite rules, and the licensing policy: Lexicons are original work, never copied from other lists.

## License

[MIT](LICENSE)
