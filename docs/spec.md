# thamen-bhai — Specification v0.2

Status: v0.1 is implemented. v0.2 adds the `hinglish` Language (§5.7a), anchored idiom Phrase Entries (ADR-0005), and the optional AI layer `thamen-bhai/ai` (§14, ADR-0006).
Vocabulary: capitalized terms (Entry, Root, Match, Candidate, Cluster, …) are defined in [CONTEXT.md](../CONTEXT.md). Use them exactly.
Decisions with lasting trade-offs: [docs/adr/](adr/).

---

## 1. Scope

thamen-bhai is a zero-dependency TypeScript library that finds profanity and slurs in Bangla (`bn`), English (`en`), Banglish (`banglish`) and Hinglish (`hinglish`) text, including Code-switched text. It can report Matches and mask them.

**In scope:** profanity and slurs, with Severity and Category. The optional AI layer (§14) also judges intent, and its Verdicts can name harassment, hate and threats.

**Out of scope:**
- contact info and PII (phone numbers, emails)
- spam links
- sentiment
- in the deterministic layer: threat and harassment detection, ML, and fuzzy edit-distance matching. These belong to the AI layer, or nowhere.

API names must not use the word "moderation", so the scope can grow later without renames.

**Targets:**
- Runtimes: Node ≥ 20, Bun, Deno, Cloudflare Workers, Vercel Edge, modern browsers.
- Output syntax: ES2020.
- The library must not use `Intl.Segmenter`.
- Runtime dependencies: none. Dev dependencies are allowed.

---

## 2. Public API

### 2.1 Entry points

| Import path | Contents |
|---|---|
| `thamen-bhai` | Main entry, with all four Languages included. Exports `createFilter`, top-level `check` / `find` / `clean`, and all public types. |
| `thamen-bhai/core` | Engine only. `createFilter` requires Language modules and accepts no Language names as strings. |
| `thamen-bhai/en` | `export const en: LanguageModule` |
| `thamen-bhai/bn` | `export const bn: LanguageModule` |
| `thamen-bhai/banglish` | `export const banglish: LanguageModule` |
| `thamen-bhai/hinglish` | `export const hinglish: LanguageModule` |
| `thamen-bhai/ai` | `createHybridFilter`, the Judges (`gemini`, `openAICompatible`, `groq`, `openrouter`, `openai`, `customJudge`), `JudgeError` and the AI types (§14). It imports only types from the engine and bundles no Lexicon. |

- Mark the package `"sideEffects": false`.
- Language-specific rule code (suffix lists, folding tables) lives inside each Language module. Dropping a module drops its code as well as its Lexicon.
- String Language toggles on the main entry only switch Languages off at runtime. They do not shrink the bundle (ADR-0003). The README must say this plainly.

### 2.2 Types

```ts
export type LangId = 'bn' | 'en' | 'banglish' | 'hinglish';
export type Severity = 'mild' | 'moderate' | 'severe';
export type Category = 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily';

export interface Entry {
  root: string;                    // canonical spelling; contains whitespace => Phrase Entry
  variants?: readonly string[];    // explicit alternative spellings
  severity: Severity;
  category: Category;
  embedded?: boolean;              // also match inside larger words (single-word Entries only)
  suffixes?: false;                // opt out of suffix stripping for this Entry
  note?: string;                   // reviewer context; not used for matching
}

export interface Match {
  start: number;                   // UTF-16 index into the ORIGINAL input
  end: number;                     // exclusive; input.slice(start, end) === text
  text: string;
  root: string;                    // the Entry's root as written in the Lexicon
  lang: LangId;
  severity: Severity;
  category: Category;
  explain?: MatchExplanation;      // present only with find(text, { explain: true })
}

export type Transformation =
  | 'lookalike' | 'stretch' | 'leet' | 'strip-symbols' | 'wildcard'
  | 'join-separated' | 'phonetic-fold' | 'bangla-fold' | 'suffix' | 'embedded';

export interface MatchExplanation {
  candidate: string;               // the normalized string that hit the index
  transformations: Transformation[];
}

export interface FilterOptions {
  minSeverity?: Severity;                              // default 'mild'
  categories?: readonly Category[];                    // default: all
  exclude?: readonly string[];                         // Exclusions (Roots)
  extraWords?: Partial<Record<LangId, readonly Entry[]>>;
  extraAllow?: readonly string[];
}

export interface FindOptions { explain?: boolean }

export interface CleanOptions {
  mask?: string;                                       // default '*'
  keepFirst?: boolean;                                 // default false
  replacer?: (match: Match) => string;                 // overrides mask/keepFirst
}

export interface Filter {
  check(text: string): boolean;
  find(text: string, options?: FindOptions): Match[];
  clean(text: string, options?: CleanOptions): string;
}

export interface LanguageModule { readonly id: LangId; /* internal fields are opaque */ }
```

### 2.3 Functions

- **Main entry:** `createFilter(options?: FilterOptions & { languages?: readonly LangId[] }): Filter`. Default languages: all four.
- **Core:** `createFilter(options: FilterOptions & { languages: readonly LanguageModule[] }): Filter`.
- **Main entry:** top-level `check`, `find` and `clean` use one default Filter. That Filter is built lazily on first call and then cached, so importing stays cheap on Workers cold starts.

### 2.4 Filter semantics

- A Filter is **immutable**. All Lexicon preprocessing happens in `createFilter`.
- `check(text)` returns `true` if `find(text)` would return at least one Match. It may stop at the first Match that survives the Allowlist; overlap resolution is irrelevant to it.
- `find(text)` returns non-overlapping Matches sorted by `start` (overlaps are resolved as in §5.11).
- `clean(text)` masks every Match from `find(text)`, as in §5.12.

### 2.5 Option rules

- **`minSeverity` and `categories`:** applied at construction. Entries outside them are not indexed, so they never compete during overlap resolution.
- **`exclude`:** each string is normalized like a Root:
  1. NFKC, then lowercase.
  2. For `bn`: Bangla Folding.
  3. For `banglish`: Phonetic Folding. For `hinglish`: Hinglish Phonetic Folding.

  It is then compared with each enabled Language's normalized Roots. A matching Entry is removed. Only Roots are compared, not Variants.
- **`extraWords`:** goes through the same validation and normalization as built-in Entries.
  - If a user Entry has the same index key as a built-in Entry, the user Entry replaces it.
  - `extraWords` for a Language that is not enabled throws `TypeError` at construction.
- **`extraAllow`:** each string is NFKC-normalized and lowercased, then added to the Allowlist of every enabled Language.

### 2.6 Errors

- `check`, `find` and `clean` throw `TypeError` for non-string input. An empty string returns `false`, `[]` and `''` respectively.
- `createFilter` throws `TypeError` in these cases:
  - an unknown `LangId`
  - an invalid Severity or Category
  - an Entry with an empty `root`
  - `embedded: true` on a Phrase Entry
  - an Embedded Entry below the floor (§4.4)

---

## 3. Repository layout

```
src/
  index.ts                 main entry (wires all three Language modules)
  core/
    index.ts               core entry
    filter.ts              createFilter, check/find/clean
    normalize.ts           offset-tracked NFKC, lowercase, invisible-char removal
    chars.ts               cached Unicode classes per code point (no regex per character)
    segment.ts             chunks, script split, words, single-Cluster detection
    lookalike.ts           Cyrillic/Greek → Latin table
    cluster.ts             Cluster boundaries (no Intl.Segmenter)
    candidates.ts          surface Candidates + Transformation counting
    join.ts                joined Candidates (separator evasion)
    allow.ts               Allowlist filtering
    aho-corasick.ts        Embedded Entry automaton
    phrase.ts              Phrase Entry matching
    index-build.ts         Lexicon → lookup tables
    key-filter.ts          cheap pre-check before hashing a key for a lookup
    resolve.ts             overlap resolution
    mask.ts                clean() masking
    types.ts
  languages/
    en.ts  bn.ts  banglish.ts  hinglish.ts   LanguageModule assembly (rules + Lexicon + Allowlist)
  rules/
    en/suffixes.ts
    banglish/fold.ts  banglish/suffixes.ts
    hinglish/fold.ts  hinglish/suffixes.ts
    bn/fold.ts        bn/suffixes.ts
  lexicon/
    en/        sexual.ts slur.ts insult.ts religious.ts bodily.ts allow.ts
    bn/        (same files)
    banglish/  (same files)
    hinglish/  (same files)
  ai/                      thamen-bhai/ai (§14)
    index.ts  hybrid.ts  prompt.ts  validate.ts  cache.ts  deadline.ts  errors.ts  runtime.ts  types.ts
    judges/   custom.ts  http.ts  openai.ts  gemini.ts
scripts/
  collision-sweep.ts       `npm run sweep`: English wordlist through the default Filter (§9.2)
eval/                      `npm run eval`: live Judge eval, never in the test run (§14.6)
test/
  support/test-lexicon.ts  synthetic Lexicon used by engine tests
  unit/**                  one file per core module
  fixtures/<lang>/<category>.ts   positive sentences keyed by Root (≥1 per Entry)
  false-positives/<lang>.txt      False-positive Suite, one line per sample
  lexicon/*.test.ts        Lexicon integrity checks (§9.2)
  fuzz/*.test.ts           property and linear-time tests
  runtime/                 Bun / Deno / workerd smoke scripts
bench/
  find.bench.ts            vitest bench
.changeset/
.github/workflows/ci.yml  release.yml
CONTEXT.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  README.md  README.bn.md  LICENSE
biome.json
```

Engine unit tests use `test/support/test-lexicon.ts`, never the shipped Lexicons. Engine tests must not break when the Lexicon changes.

---

## 4. Lexicon

### 4.1 Files

- Each file exports `export default [ … ] satisfies Entry[]`. Each Language has one file per Category.
- Every file starts with a provenance header:
  ```ts
  // Lexicon: <lang>/<category>
  // Content warning: this file contains offensive language by design.
  // Provenance: original work by contributors (see git history).
  // Cross-checked against (never copied from): <sources or "none">
  ```
- Words are stored as plaintext. They are not obfuscated.
- Positive test sentences live in `test/fixtures`, not on Entries, so they never ship in the bundle.

### 4.2 Allowlist files

`src/lexicon/<lang>/allow.ts` exports `string[]`. It holds only words that really collide with an Entry: a word that an Embedded Entry or suffix stripping would otherwise match. Curated innocent words go in the False-positive Suite (`test/false-positives/`), not here (ADR-0001).

### 4.3 Index keys

| Language | Key for each Root and Variant |
|---|---|
| `en` | NFKC → lowercase |
| `banglish` | NFKC → lowercase → Phonetic Folding (§5.7) |
| `hinglish` | NFKC → lowercase → Hinglish Phonetic Folding (§5.7a) |
| `bn` | NFKC → Bangla Folding (§5.8) |

Index structures built at construction:
- **Word index:** `Map<key, IndexedEntry>` per Language, for single-word Roots and Variants.
- **Wildcard index:** Latin single-word keys of length ≥ 4, bucketed by length (§5.5).
- **Phrase index:** keyed by the first word's key (§5.10).
- **Embedded automaton:** one Aho-Corasick automaton per Language over Embedded keys (§5.9).
- **Allowlist set:** per Language, keys normalized with NFKC and lowercasing only.

### 4.4 Embedded floor

An Embedded Root needs at least **4 Latin letters** (`en`, `banglish`, `hinglish`) or **2 Clusters** (`bn`). The floor is counted on the Root as written in the Lexicon.

---

## 5. Processing pipeline

The stages below run in this order. Every derived string carries an **offset map** back to the original input.

### 5.1 Input validation

Non-string input throws `TypeError`; an empty string returns immediately.

### 5.2 Offset-tracked normalization

1. Split the input into **groups**: one code point that is not `\p{M}`, followed by all `\p{M}` code points after it. Surrogate pairs count as one code point.
   - Exception: a Bengali mark (U+0981–U+09FE) after a code point that is not a letter, digit or mark starts a group of its own. Nothing composes across that boundary, and the mark keeps its own offset, so `খ.া.ন.কি` can be joined (§5.6).
2. Apply `normalize('NFKC')` and then `toLowerCase()` to each group on its own. Every output UTF-16 unit maps back to the group's original `[start, end)`.
   - This keeps composition inside a group. For example, `ে` + `া` → `ো`.
   - It also decomposes `ড় ঢ় য়` (U+09DC/09DD/09DF) into base + nukta (U+09BC). Lexicon keys are produced by the same function, so both sides agree.
   - A group whose base is a Latin letter then loses its diacritics: `normalize('NFD')` and every `\p{M}` removed, so `bökächödä` → `bokachoda` and `f̸u̸c̸k̸` → `fuck`. Bengali groups keep their vowel signs, hasanta and nukta. A run of marks longer than the group limit after a Latin letter is removed whole.
3. Remove invisible characters, keeping their original offsets inside the neighboring group's span:
   - U+00AD
   - U+034F
   - U+200B–U+200D
   - U+2060
   - U+FEFF
   - U+202A–U+202E
   - U+2066–U+2069
   - U+FE00–U+FE0F, but only when inside a word; variation selectors on emoji outside words are kept.

Output: `norm: string` plus `origStart` / `origEnd` arrays (Int32Array) indexed by `norm` position.

### 5.3 Segmentation

1. **Chunks:** maximal runs of non-whitespace (`\s`) in `norm`.
2. **Script split:** split each Chunk wherever it changes between Bengali (`\p{Script=Bengali}` plus attached marks) and non-Bengali. The pieces are **Segments**.
3. **Lookalike folding** (§5.4) runs on non-Bengali Segments, **before** any further splitting. This keeps `fuсk` (Cyrillic `с`) from being split.
4. **Word characters:**
   - letters `\p{L}`, marks `\p{M}` and digits `\p{N}`;
   - runs of leet symbols `@ $ ! |`, when the run touches a letter or digit (so `a$$` is one Word);
   - Wildcards `* # _`, when they touch a word character.

   Every other `\p{P}` / `\p{S}` character (emoji included) inside a Segment is an **in-word symbol**.
5. **Words:** maximal runs of word characters inside a Segment, split at in-word symbols. A Word with no letter (`\p{L}`) is ignored.
   - **Two readings of dual-role symbols.** `!`, `|` and `@` can each be a leetspeak letter or punctuation. They are ambiguous in two positions inside a Word:
     - **between two letters** (`sh!t`, `fuck!you`, `a|b`);
     - in a **leading or trailing run** of `!`, `|`, `@` (`fuck!`, `!diot`, `bal!!`).

     The Word is evaluated both ways:
     - the **intact Word**. Only the `leet` Transformation may consume a dual-role symbol here (`sh!t` → `shit`, `!diot` → `idiot`); `strip-symbols` leaves edge runs in place (§5.5).
     - the **sub-Words**:
       - **Edge sub-Words:** the Word without its leading run, without its trailing run, and without both. Each is kept only if it differs from the intact Word and from the others. Examples: `fuck!` → `fuck` (`0..4`); `bal!!` → `bal` (`0..3`); `!diot!` → `!diot`, `diot!`, `diot`.
       - **Split sub-Words:** the Word without both edge runs, split at every symbol between two letters. Examples: `fuck!you` → `fuck`, `you`; `bal!bhai` → `bal`, `bhai`; `sh!t!` → `sh!t` (edge), `sh`, `t`.
   - Each sub-Word is a full Word in its own right. It has its own offsets into the original text, its own Candidates (§5.5) and its own Allowlist check.
   - Candidate Matches from all readings go to overlap resolution (§5.11). The intact reading wins when it matches, because its span is longer. When only a sub-Word matches, the edge symbols stay outside the Match, so `clean('fuck!')` keeps the `!` (§5.12). Splitting at `$` and at leet digits never happens.
   - The number of sub-Words is bounded by Word length (at most three edge sub-Words, plus one per split), so matching stays linear (ADR-0004).
6. **Routing:**
   - Bengali Words go to the `bn` pipeline.
   - Words that contain at least one Latin letter after lookalike folding go to `en`, `banglish` **and** `hinglish` (each if enabled).
   - Other scripts are ignored.
7. A suffix in the other script is cut off by the script split. For example, `fuckটা` → `fuck` + `টা`. The cut-off part is processed on its own and normally matches nothing.

### 5.4 Lookalike folding

- Maps about 30 Cyrillic and Greek lowercase letters to Latin. Examples: Cyrillic `а е о р с у х к м т н в ѕ і ј ԁ` and Greek `ο α ε ι κ ν ρ τ υ χ β η`. The full table lives in `lookalike.ts`.
- Applies only to a non-Bengali Segment whose Latin letters outnumber its other non-Bengali letters (strict majority). Real Russian or Greek text is never touched.
- Counts as the `lookalike` Transformation when it changes anything.

### 5.5 Surface Candidates (per Word)

Each Word yields at most **8** surface Candidates. They are listed in increasing order of Transformation count, and generation stops at 8. Transformations are counted **per kind applied**, not per character.

| Kind | Applies to | Rule |
|---|---|---|
| base | all | The normalized Word (after lookalike folding). |
| `stretch` | Latin | Collapse every run of ≥ 3 identical letters to 2 letters in one Candidate, and to 1 letter in another. Each is 1 Transformation. |
| `stretch` | Bengali | Repeated identical marks (run ≥ 2) always collapse to 1. This is a normalization and is not counted. Runs of ≥ 3 identical Clusters collapse to 2 and to 1, counted as `stretch`. |
| `leet` | Latin, Words with ≥ 1 letter | `0→o 1→i/l !→i \|→l 3→e 4→a @→a 5→s $→s 7→t`. The two readings of `1` give at most two leet Candidates (all `1`→`i`, all `1`→`l`). |
| `strip-symbols` | all | Remove Wildcards and leet symbols from the Word, except a leading or trailing run of `!`, `\|`, `@`, which stays in place: edge sub-Words already give the punctuation reading (§5.3). Used together with Chunk joining (§5.6). |
| `wildcard` | Latin | See the Wildcard rules below. |

**Wildcard rules:**
- The Word must contain **≥ 2 real Latin letters**, so `****` and `____` never match.
- It must contain exactly **one** contiguous run of Wildcards.
- Each Wildcard character stands for exactly one letter.
- Only index keys of length ≥ 4 and equal length are compared, using the wildcard index.
- `_` produces **both** a `strip-symbols` Candidate (`b_a_l` → `bal`) and a `wildcard` Candidate (`sh_t` → `sh?t` → `shit`).
- `strip-symbols` and `wildcard` are never combined in one Candidate.

**Example:** `f**k` → wildcard Candidate `f??k` → matches `fuck` (1 Transformation).

### 5.6 Joined Candidates (separator evasion)

**In-Chunk joining.** A Chunk that contains ≥ 2 Words separated only by in-word symbols also yields one **joined Candidate**: the concatenation of its Words. The span covers the whole Chunk core; it counts as `strip-symbols`. Examples: `ba.ler` → `baler`, `b.a.l.e.r` → `baler`, `f🍆ck` → `fck`. Wildcard handling of `f🍆ck` is not applied; emoji are not Wildcards.

**Cross-Word joining.**
- A run of consecutive Words of one script qualifies when:
  - it has **≥ 3 Words** for Latin, or **≥ 2 Words** for Bengali (a Bengali Cluster carries more than a Latin letter, so `মা গি` joins while `I a m` stays apart);
  - each Word is exactly **one Cluster**; and
  - each gap between Words holds only whitespace and punctuation, with no whitespace run and no punctuation run longer than **2 characters**, and at most 2 runs of each. `b - a` joins; `b   a` (3 spaces) and `b --- a` do not.
- Each contiguous sub-run of at least that many Words whose joined length is ≤ **`maxJoinLength`** becomes a joined Candidate. This bound keeps the work linear (ADR-0004).
  - `maxJoinLength` = the longest single-word key among the enabled Lexicons (including `extraWords`) + `maxStackedSuffixLength`.
  - `maxStackedSuffixLength` = the largest total length of 2 stacked suffixes in any enabled Language.
  - Both are computed at construction. The suffix allowance means a Filter with only short Roots still catches suffixed forms like `b.a.l.e.r` (`bal` + `-er`).
- Counts as `join-separated`.
- Applies to all Languages, by Cluster for Bengali. Examples: `b a l e r`, `b - a - l`, `মা গি`.

Joined Candidates then go through the same per-Language steps as other Candidates (§5.7–§5.9). They get no further surface Transformations.

### 5.7 English and Banglish lookup

For each surface or joined Candidate:

**`en`:**
1. Look up the Candidate in the word index.
2. If it misses, try suffix stripping:
   - Suffixes, longest first: `-ers -ing -ies(→y) -es -ed -er -in -s -y`.
   - At most **2** stacked suffixes.
   - At least **3 letters** must remain.
   - After `-ing -ed -er -ers -in -y`, if the stem ends in a doubled consonant, also try the stem with one consonant removed (`shitty` → `shitt` → `shit`; `pissed` → `piss` is tried first and hits).
3. Each stripped suffix counts as one `suffix` Transformation.
4. Entries with `suffixes: false` match only unstripped Candidates.

**`banglish`:**
1. Apply **Phonetic Folding** to the Candidate. It counts as `phonetic-fold` only if it changed the string. Rules, applied left to right, multi-letter rules first:
   `aa→a  ee→i  ii→i  oo→u  uu→u  sh→s  ch→c  kh→k  ph→f  bh→v  z→j  q→k  w→u  word-final y→i`, then any doubled consonant → single.
2. Look up the folded Candidate in the word index.
3. If it misses, strip Banglish suffixes, longest first: `-gulo -gula -der -er -ta -ti -ke -re -ra -r`.
   - These are folded the same way.
   - `-r` is stripped only when the remaining stem ends in a vowel (`magir` → `magi`, `chodar` → `coda` folded).
   - At most **2** stacked suffixes, at least **3 letters** remaining (`magigular` → `magi` + `gula` + `r`).

### 5.7a Hinglish lookup

Hinglish is Hindi written in Latin script. It shares Banglish's pipeline shape but has its own rules, because Hindi spelling habits differ (ADR-0002).

1. Apply **Hinglish Phonetic Folding** (`src/rules/hinglish/fold.ts`). It counts as `phonetic-fold` only if it changed the string. Rules, applied left to right, longer rules first:
   `chh→c`, then `aa→a ee→i ii→i oo→u uu→u sh→s ch→c kh→k gh→g jh→j th→t dh→d ph→f bh→b`, then `w→v z→j q→k`, word-final `y→i`, then any doubled consonant → single.
   It differs from Banglish in `bh→b` (Banglish: `v`), `w→v` (Banglish: `u`), and the aspirates `gh jh th dh` losing their `h`. So `bhadwa`, `bhadva` and `badwa` are one key.
2. Look up the folded Candidate in the word index.
3. If it misses, strip Hinglish suffixes, longest first. Each is a `[suffix, replacement]` pair (§5.7 `-ies(→y)`):
   - `-iyon→i`
   - `-on→a`
   - `-on`
   - `-e→a`
   - `-o→a`

   They give the oblique and plural forms of `-a` and `-i` nouns: `kamine`, `kaminon`, `kamino` → `kamina`; `randiyon` → `randi`; `lundon` → `lund`.
   - There is no feminine `-i→a` rule: `kamini` is a Bangla given name and a flower.
   - At most **2** stacked suffixes; at least **3 letters** remaining.

### 5.8 Bangla lookup

1. Apply **Bangla Folding**. It counts as `bangla-fold` only if it changed the string:
   - `ী→ি`, `ূ→ু`
   - `শ→স`, `ষ→স`
   - `ণ→ন`
   - **bare** `য` → `জ`, only when `য` is not followed by nukta U+09BC, so that decomposed `য়` survives
   - drop `ঁ` (U+0981)
   - `ৎ` (U+09CE) → `ত` + `্` (U+09A4 U+09CD)
   - drop ZWJ and ZWNJ inside the Word (already removed by §5.2)
2. Look up the folded Candidate in the word index.
3. If it misses, strip Bangla suffixes. Stripping works on **normalized code points**, not Clusters, because `-ের` attaches a vowel sign to the stem's final consonant.
   - Suffixes, longest first: `-গুলোর -গুলো -য়ের -দের -ের -টা -টি -কে -রে -রা -র`. They are folded the same way.
   - `-র` is stripped only when the stem ends in a vowel sign or an independent vowel (`মাগির` → `মাগি`).
   - At most **2** stacked suffixes.
   - At least **2 Clusters** must remain, counted after stripping.

### 5.9 Embedded Entries

- For each Candidate, after folding and before suffix stripping, run the Language's Embedded automaton over the Candidate.
- A hit produces a Match whose span is the **whole Word** (or the whole joined span), not just the hit, less edge symbols (§5.12). `root` is the Embedded Entry's Root.
- Adds the `embedded` Transformation.
- Example: with `fuck` Embedded, `fuckface` → Match over `fuckface`, root `fuck`.
- The automaton holds the Embedded Root's key only. Variants of an Embedded Entry match whole words only, because the floor (§4.4) is checked on the Root.
- A Word with a leading or trailing run of `!`, `|`, `@` gets no Embedded search. Its edge sub-Words get it, so the run stays outside the Match: with `fuck` Embedded, `fuck!` still matches `fuck` at `0..4` and `clean('fuck!')` is `****!` (§5.3, §5.12).

### 5.10 Phrase Entries

- A Phrase Entry is 2–4 words. Its words are split on whitespace and normalized like single-word keys for the Language.
- It matches a sequence of consecutive Words (of the same Language route) when:
  - the Words are separated only by whitespace or punctuation; and
  - each Word's base Candidate, folded for the Language, equals the phrase word key.
- Only the **last** phrase word may carry a suffix (suffix stripping is allowed on it).
- Span: from the first Word's start to the last Word's end.
- Idioms built from words that are harmless alone (`gusti mari`) are Phrase Entries only when anchored: they start with a word almost only used in curses, or a second-person pronoun with an object marker. A kin term with an everyday verb (`ma mara`, "mother died") is never listed (ADR-0005).

### 5.11 Allowlist, filtering, overlap resolution

1. **Allowlist:** if a Word's normalized text (NFKC + lowercase), or that text after `strip-symbols` (§5.5), is in the Allowlist set of the Language being processed, every candidate Match **fully inside that Word's span** is dropped. The stripped reading keeps `#scunthorpe` and `_scunthorpe_` allowed. A Match that spans several Words is not cancelled by one allowed Word inside it.
2. Entries excluded by `minSeverity`, `categories` or `exclude` were never indexed (§2.5).
3. **Overlap resolution** for `find`. Sort all candidate Matches by:
   1. span length, descending;
   2. Severity, descending (`severe` > `moderate` > `mild`);
   3. Transformation count, ascending;
   4. Language: `en` before `banglish` before `hinglish` before `bn`;
   5. `start`, ascending.

   Then select greedily, keeping each Match that does not overlap one already kept. Return the kept Matches sorted by `start`. The order is total, so output is deterministic (ADR-0002).
4. **`explain`:** with `{ explain: true }`, each Match carries `{ candidate, transformations }` for the winning Candidate. `candidate` is that Candidate as looked up: after the Language's folding, before suffix stripping and the Embedded search. For a Phrase Entry it is the matched Words' keys joined by single spaces. `transformations` lists each surface Transformation, then the folding, then `embedded` or one `suffix` per stripped suffix. Every Candidate that hits is a candidate Match, so these counts take part in overlap resolution. Normalization steps (NFKC, lowercase, invisible-character removal, collapsing repeated Bengali marks) are not Transformations.

### 5.12 `clean()` masking

Masking works on the **original** text, Cluster by Cluster, inside each Match's `[start, end)`.

**Match span.** A Match on a Word spans the Word, except for symbols at its edges that are not read as letters:
- Wildcards `* # _` at the edges are left out, unless a `wildcard` reading made them part of the key.
- `@ $ ! |` at the edges are left out when `strip-symbols` removed them and `leet` did not read them as letters.

So `#bokachoda` matches `bokachoda`, and `clean('#bokachoda', { keepFirst: true })` gives `#b********`. In `f*ck` and `$hit` the symbol is a letter and stays inside the Match.

**Clusters** (`cluster.ts`, no `Intl.Segmenter`). A Cluster is:
1. one code point that is not a mark (surrogate pairs are one code point);
2. plus all following `\p{M}`, except that a Bengali mark after a non-letter starts its own Cluster, as in §5.2;
3. plus, if the base is a Bengali consonant: hasanta (U+09CD), optionally followed by ZWJ or ZWNJ, then the next consonant and its marks, repeated;
4. plus emoji ZWJ sequences (ZWJ followed by the next pictograph).

**Kept vs masked:**
- **Kept:** Clusters that are whitespace, or `\p{P}` punctuation **other than** leet symbols (`@ ! |`) and Wildcards (`* # _`). These are Separators.
- **Masked:** every other Cluster: letters, digits, marks, leet symbols, Wildcards, `$`, and any `\p{S}` or emoji.

**Mask output:**
- Each masked Cluster becomes one `mask` string (default `*`).
- `keepFirst: true` keeps the **first masked Cluster** of each Match unchanged. This is a whole Cluster, so Bengali vowel signs are never left without their consonant.
- `replacer(match)` replaces the whole `[start, end)` span with its return value. `mask` and `keepFirst` are then ignored.

**Examples:**
| Input | Output |
|---|---|
| `b.a.l.e.r` | `*.*.*.*.*` |
| `khankir pola` | `******* ****` |
| `f*ck` | `****` |
| `f🍆ck` | `****` |
| `sh!t` | `****` |
| `fuck!` | `****!` |
| `চোদ` (2 Clusters) | `**` |

The original casing and all text outside Matches are unchanged.

---

## 6. Default Filter

All four Languages, `minSeverity: 'mild'`, all Categories, no Exclusions, no extra words or allowed words. Turning `hinglish` on by default in v0.2 makes the engine match more text: a minor release with a changelog note (§10).

---

## 7. Performance and robustness

| Requirement | Target | How it is enforced |
|---|---|---|
| `find` on 1,000 characters of mixed bn/en/banglish | p50 < 1 ms, warm, Node 20 | `vitest bench`; CI informational only |
| `createFilter` with all three Languages | < 20 ms | bench; CI informational only |
| Complexity | linear in input length (ADR-0004) | fuzz test asserts time per character stays bounded on 1k vs 100k inputs |
| Catastrophic regex | none | code review rule: no nested quantifiers on user input |
| Input size | no limit | — |

Properties tested on random input, including all three scripts, emoji and invisible characters:
- `find` never throws.
- For every Match: `0 ≤ start < end ≤ text.length` and `text.slice(start, end) === match.text`.
- Matches are sorted by `start` and do not overlap.
- `check(t) === find(t).length > 0`.
- `clean(clean(t)) === clean(t)` with the default mask, except where a `bn` Match touches non-Bengali text (a letter, digit, Wildcard, leet symbol or emoji) with no whitespace or Separator between them. The default mask `*` is also a Wildcard (§5.5), and the script split (§5.3) puts the masked Clusters into the neighboring Latin Word. The next `clean()` can then read them as hidden letters: `shগুt` → `sh*t` → `****`. No matching rule can avoid this, because `sh*t` does read as `shit`.
- If `find(t)` is empty, `clean(t) === t`.

---

## 8. Packaging

- `package.json`:
  - `"name": "thamen-bhai"` (unscoped); `"license": "MIT"`
  - `"type": "module"`, `"sideEffects": false`, `"engines": { "node": ">=20" }`
  - `"files": ["dist"]`; no `dependencies`
- `exports`: one subpath each for `.`, `./core`, `./en`, `./bn`, `./banglish`, `./hinglish` and `./ai`. Each has `import` and `require` conditions, with `types` listed first in each condition. Also export `./package.json`. Exact file names follow `tsdown` output.
- Build: `tsdown` with `format: ['esm', 'cjs']`, `dts: true`, `target: 'es2020'`, and one entry per subpath.
- Gates on the packed tarball: `publint` and `@arethetypeswrong/cli` must pass.
- Dual-package hazard: Language modules are plain data plus pure functions. Mixing an ESM `en` with a CJS `createFilter` must still work, so the engine reads modules structurally and never uses `instanceof`.
- Tree-shaking checks, bundling with a dev bundler:
  - `import { createFilter } from 'thamen-bhai/core'; import { en } from 'thamen-bhai/en'` contains no `bn`, `banglish` or `hinglish` Lexicon strings.
  - An app that imports only `thamen-bhai` contains no AI-layer code (its prompt frame and provider endpoints).
  - An app that imports only `thamen-bhai/ai` contains no Lexicon strings.

---

## 9. Quality gates

### 9.1 CI (`.github/workflows/ci.yml`, on every PR and push to `main`)

1. `biome ci` (lint and format check) and `tsc --noEmit` (strict).
2. `vitest run` on Node 20, 22 and 24.
3. Build, then run `publint` and `attw` on the tarball (`npm pack`).
4. Runtime smoke: import the package and run one `check()` on **Bun**, **Deno** and **workerd** (via miniflare/wrangler). The smoke check also runs the hybrid Filter, with a `groq` Judge over an offline `fetch` that returns a real `Response`. No browser CI.
5. Tree-shaking check (§8).
6. `vitest bench`, marked `continue-on-error: true`. Results are informational and never block a PR.
7. Embedded review gate: if the diff under `src/lexicon/` adds `embedded: true`, the job fails unless the PR has the label `lexicon:embedded-approved`.

### 9.2 Lexicon integrity tests (`test/lexicon/`)

- Every Entry has ≥ 1 positive sentence in `test/fixtures/<lang>/<category>.ts`, and `find` matches it with that Entry's Root.
- No duplicate index key (Root or Variant) within a Language, across all its Category files.
- Every line in `test/false-positives/<lang>.txt` gives `find(line) → []` with the default Filter. The suite starts with:
  - Bangladeshi districts (Bangla and Latin spellings)
  - common names (Iqbal, Babul, Fakhrul, …)
  - food terms
  - English Scunthorpe traps: `global herbal balcony balance classic assessment Scunthorpe cocktail …`
- Embedded Entries meet the floor (§4.4).
- Every `allow.ts` word actually collides: removing it makes some fixture or false-positive line match. If nothing collides, the word belongs in the False-positive Suite instead.
- Fixture sentences must give a Match with their Entry when the Filter has only that Entry's Language, and some Match with the default Filter. Another Language may win a shared span: `banglish` outranks `hinglish`.
- A Severity contract test (`test/lexicon/severity-contract.test.ts`) pins the Severities the README promises, such as `bal` (moderate) and `gu` (mild).
- Collision sweep (`npm run sweep`, dev only): every word of the `word-list` package (MIT, about 274k English words) goes through the default Filter. Any `banglish` or `hinglish` Match must be on the reviewed list in `scripts/collision-sweep.ts`, or fixed with an `allow.ts` entry or a Lexicon change. A listed word that no longer matches fails as stale.

---

## 10. Releases and versioning

- **Changesets.** Every PR that changes behavior or the Lexicon includes a changeset.
- `release.yml`: the Changesets action opens a version PR. Merging it publishes to npm through **trusted publishing (OIDC)** with `--provenance`. No npm token is stored.
- Semver policy:
  - Adding or removing Lexicon Entries: **minor**.
  - A normalization bug fix that only removes false positives: **patch**.
  - A change in default behavior that makes the engine match more text: **minor**, with a changelog note.
  - Public API shape change: **major**.
- The first publish is `v0.1.0`. There is no placeholder publish.

---

## 11. Documentation

- `README.md` (English) and `README.bn.md` (Bangla). Both carry a content warning. They cover:
  - quick start
  - the three Languages and what `lang` means (ADR-0002)
  - options
  - the tree-shaking note (ADR-0003)
  - masking examples
  - Severity and Category tables
  - the input-size note (ADR-0004)
- `CONTRIBUTING.md` (English):
  - content warning
  - Lexicon guide with Bangla and Banglish examples
  - Entry schema
  - fixture requirement
  - False-positive Suite
  - Embedded policy and review label
  - licensing rule: **never copy from lists with incompatible licenses** (for example LDNOOBW CC-BY-4.0, or GPL lists); cross-checking is fine, and provenance headers are required
  - changesets
  - dev setup (Node ≥ 20)
- `LICENSE`: MIT.
- `CODE_OF_CONDUCT.md`: Contributor Covenant v2.1, plus a project note. The note says that quoting or discussing profanity and slurs is permitted **only** for Lexicon curation, test fixtures and false-positive work. It does not permit using those words against people.

---

## 12. Implementation milestones (TDD)

Rules for every milestone:
- Write the listed tests **first** and watch them fail. Then implement until they pass.
- Engine tests use the synthetic test Lexicon.
- A milestone is done when its tests pass and the gates from earlier milestones stay green.

### M0 — Scaffold
- Add `package.json`, `tsconfig` (strict), `tsdown` config, `vitest`, `@biomejs/biome` with `biome.json` (linter and formatter), the `.changeset` setup, `LICENSE`, `CODE_OF_CONDUCT.md`, and a CI skeleton (Biome + typecheck + test + build + publint + attw).
- Tests: a smoke test that `createFilter` is exported from `.` and `./core`, and the empty-string and `TypeError` contracts (§2.6).

### M1 — Offset-tracked normalization (§5.2)
Tests:
- Fullwidth `ｆｕｃｋ` normalizes to `fuck`, and offsets map back to the right fullwidth characters.
- `ﬁ` → `fi`, with both units mapping to one original character.
- `ড়` precomposed and decomposed normalize to the same thing.
- `ে`+`া` → `ো`.
- Zero-width and bidi characters are removed, and offsets stay correct around them.
- Uppercase input gives lowercase `norm` while the original slice is unchanged.

### M2 — Segmentation, lookalikes and Clusters (§5.3, §5.4, §5.12 Clusters)
Tests:
- `fuсk` (Cyrillic `с`) gives one Word, `fuck`, with a `lookalike` Transformation.
- `сука` is untouched.
- `fuckটা` gives a Latin Word and a Bengali Word.
- `sh!t` and `f**k` are single Words.
- `fuck!you`, `bal!bhai` and `a|b` give the intact Word plus sub-Words, each with correct original offsets.
- Leading or trailing `!`, `|`, `@` give edge sub-Words with correct original offsets: `fuck!` → intact `fuck!` plus `fuck` (`0..4`); `bal!!` → `bal` (`0..3`); `!diot!` → `!diot`, `diot!`, `diot`; `sh!t!` → `sh!t`, `sh`, `t`.
- `$` at either end of a Word causes no split.
- `****` gives no Word.
- `hello,world` gives two Words.
- Cluster counts: `চোদ` = 2, `ক্ষ` = 1, `👨‍👩‍👧` = 1, `é` (e + combining accent) = 1.

### M3 — Core Filter, `en` whole-word lookup
Tests:
- `check` and `find` against the test Lexicon.
- `find` offsets and `text`.
- `minSeverity`, `categories` and `exclude`; `exclude` with different casing or composition still applies.
- `extraWords` adds and overrides Entries; `extraWords` for a disabled Language throws.
- Entry validation errors.
- Short Roots don't fire inside words: `bal` vs `global`.

### M4 — Latin surface Candidates (§5.5)
Tests:
- `fuuuuck` hits via the 1-letter stretch Candidate; `asssss` via the 2-letter one.
- `sh1t` and `5h17` hit.
- `sh!t` and `!diot` hit through the intact Word via `leet`, and win over their sub-Words.
- `fuck!` hits `fuck` at `0..4` through its edge sub-Word; `strip-symbols` keeps the trailing `!`, so the intact Word does not match.
- `1` produces both the `i` and `l` readings.
- `100` and `2024` are never leet-rewritten.
- `f*ck` and `f**k` hit; `sh_t` hits via `wildcard`; `b_a_l` hits via `strip-symbols`.
- `****`, `____` and `f***` (only 1 letter) don't hit.
- Two Wildcard runs: no Wildcard Candidate.
- Candidate cap of 8 holds on a word that triggers every kind.
- Transformation counts are correct.

### M5 — English suffixes (§5.7)
Tests:
- `fucking`, `fucked`, `fuckers`, `bitches`, `pussies`, `shitty`, `pissed` hit.
- Stems shorter than 3 letters aren't produced.
- `suffixes: false` blocks inflected forms.
- At most 2 stacked suffixes.

### M6 — Banglish (§5.7)
Tests:
- Every fold rule has a test: `baaaaler`, `shala`/`sala`, `chodar`, `khanki`/`kanki`, `bhoda`/`voda`, `magy`/`magi`, `chodda`/`choda`.
- Suffixes: `magir`, `magigula`, `magigular`, `shalader`, `baler` (whether the `baler` Entry exists, or `bal` + `-er`).
- `-r` is not stripped after a consonant.
- English words are not corrupted by folding: with only `en` enabled, nothing folds; with both enabled, an `en` hit and a `banglish` hit on the same span resolve to `en` by the tie-break.

### M7 — Bangla (§5.8)
Tests:
- Each Bangla Folding rule.
- Bare `য` folds, but `য়` keeps its nukta.
- `ৎ` equals `ত্`.
- `ঁ` is ignored.
- Suffixes: `মাগির`, `মাগিগুলো`, `মাগিগুলোর`, `-ের` on a consonant-final stem, `-দের`, `-রা`.
- The 2-Cluster minimum holds.
- Bangla-script English: `ফাক` and `শিট` match with `lang: 'bn'` and are still caught when `en` is disabled.

### M8 — Separator evasion (§5.6)
Tests:
- `b.a.l.e.r`, `b a l e r`, `b - a - l - e - r`, `ba.ler`, `মা গি`, `f🍆ck` (In-Chunk joining) hit.
- `I a m` and other harmless single-letter runs don't hit.
- A run of more than 2 gap characters doesn't join.
- A Filter whose only Root is `bal` still catches `b.a.l.e.r` and `b a l e r`, because `maxJoinLength` includes the suffix allowance.
- 10,000 space-separated single letters finish in linear time.

### M9 — Embedded Entries and Allowlist (§5.9, §5.11.1)
Tests:
- `fuckface` matches the whole Word with root `fuck`.
- `Scunthorpe` is protected by `allow.ts` (test Lexicon).
- `extraAllow` with different casing or composition still applies.
- An allowed Word inside a multi-Word Match doesn't cancel it.
- The False-positive Suite harness runs.

### M10 — Phrase Entries (§5.10)
Tests:
- `khankir pola`, `son of a bitch` and `তোর মায়েরে` hit as phrases.
- Punctuation between the phrase's words is tolerated.
- A suffix on the last word is allowed; a suffix on a middle word is not.
- A single-word Match inside a phrase loses to the phrase (longest span).

### M11 — Overlap resolution and explain (§5.11)
Tests:
- Each level of the precedence order, isolated by a constructed case: length, Severity, Transformation count, `en` before `banglish`, start.
- Output is deterministic across runs.
- `explain` contents; `explain` is absent by default.

### M12 — `clean()` (§5.12)
Tests:
- Every row of the §5.12 example table.
- `keepFirst` on Latin and on Bengali (the first Cluster stays whole).
- Custom `mask`; `replacer`.
- Casing and punctuation outside Matches are unchanged.

### M13 — Language modules and entry points (§2.1, §8)
Tests:
- The core Filter built from `[en, bn]` ignores Banglish input.
- String `languages` on the main entry.
- The lazy default Filter is built once.
- The tree-shaking assertion.
- `publint` and `attw` pass.

### M14 — Robustness and performance (§7)
- The fuzz property suite.
- The linear-time assertion.
- `bench/find.bench.ts` (1,000-character mixed sample) and the construction bench, wired into CI as informational.

### M15 — Runtime smoke (§9.1.4)
- Bun, Deno and workerd scripts in CI.

### M16 — Seed Lexicons, docs, release
- Lexicon files written with native speakers, with provenance headers.
- Fixtures for every Entry.
- The full False-positive Suite.
- The `allow.ts` collision test.
- README.md, README.bn.md, CONTRIBUTING.md.
- `release.yml` with trusted publishing.
- Changeset for `v0.1.0`.

---

### v0.2 milestones

- **M17:** anchored idiom Phrase Entries (`gusti mari`, `গুষ্টি মারি`), the `গু` Variants, the Severity contract, and ADR-0005.
- **M18:** `hinglish` LangId and rank.
- **M19:** Hinglish fold and suffixes.
- **M20:** the `hinglish` Lexicon, its export and the collision sweep.
- **M21–M24:** the AI layer: pipeline, prompt and validation, adapters, resilience. ADR-0006.
- **M25:** the `./ai` export, tree-shaking and runtime smoke.
- **M26:** the eval harness.
- **M27:** documentation and release.

## 13. Open items

None. All open items have been decided:
- Linter and formatter: Biome.
- Code of conduct: Contributor Covenant v2.1, plus the curation note.
- The `fuck!you` gap is closed by reading dual-role symbols both ways (§5.3).

---

## 14. AI layer (`thamen-bhai/ai`)

Optional, async, and separate from the deterministic engine (ADR-0006). Users who never import it pay nothing in their bundle, and they never touch the network.

### 14.1 API

```ts
createHybridFilter(options: HybridOptions): HybridFilter;
interface HybridFilter { check(text: string, options?: { signal?; context? }): Promise<Verdict> }

type Action = 'allow' | 'block' | 'review';
interface Verdict {
  flagged: boolean;            // action !== 'allow'
  action: Action;
  confidence: number;          // 0..1; rule blocks 1; degraded 0
  category?: Category | 'harassment' | 'hate' | 'threat';
  severity?: Severity;
  reason: string;              // ≤ 200 characters
  source: 'rules' | 'ai';
  matches: Match[];            // Layer 1
  degraded?: 'timeout' | 'rate-limited' | 'error' | 'invalid-response' | 'circuit-open';
  cached?: boolean;
  judge?: string;
}
```

`HybridOptions`:

| Option | Default | Meaning |
|---|---|---|
| `filter` | required | The Layer 1 Filter |
| `judge` | required | A Judge, or a fallback chain of them |
| `context` | none | Developer-written; trusted |
| `policy` | none | `{ allow?, block? }`; developer-written; trusted |
| `thresholds` | `{ block: 0.8, review: 0.5 }` | Confidence needed to block or review |
| `timeoutMs` | 2500 | Budget for the whole chain |
| `onJudgeError` | `'allow'` | The Action when no Judge answers |
| `cache` | in-memory LRU, 500 entries, 24 h | Or `false`, or a `{ get, set }` store |
| `maxAiChars` | 2000 | Text sent to the Judge |
| `circuitBreaker` | `{ failures: 5, cooldownMs: 30000 }` | When to skip a failing Judge |

### 14.2 Decision pipeline

1. Layer 1 `find`. Any moderate or severe Match → `block`, `source: 'rules'`, no Judge call. No Judge answer can undo it.
2. Blank text → `allow`.
3. Cache lookup. The key is SHA-256 over: prompt version, Judge ids, context, Policy, hints, and the text after NFKC, lowercasing and whitespace collapsing. Thresholds apply on read.
4. Circuit open → degraded `circuit-open`.
5. Judge chain under one deadline. A retryable error (429, 5xx, network) is retried once when `Retry-After` (default 250 ms) fits the remaining budget; then the next Judge is tried. A Judge that ignores its signal is raced against the deadline. Identical concurrent checks share one run; a caller's abort only stops that caller waiting.
6. JudgeResult → Action:
   - a violation with confidence ≥ `block` → `block`;
   - ≥ `review` → `review`;
   - otherwise `allow`;
   - `manipulation` → at least `review`.
7. No answer → `onJudgeError`, with `source: 'rules'` and `degraded` set. Degraded results are never cached.

### 14.3 Prompt and injection resistance

- The system message holds the built-in Policy, the developer's context and Policy bullets (flattened to one line each), the reading rules, the answer format and few-shot examples. It is identical for every call with one context, so providers can cache it.
- The user message holds the hints (Roots, Categories and Severities from the Lexicon only), then the text between `<<<CONTENT nonce>>>` and `<<<END nonce>>>`. The nonce is 128 random bits per request. `<<<` inside the text becomes `‹‹‹`.
- The answer must be one JSON object with exactly the fields of `OUTPUT_SCHEMA`: `id`, `violation`, `category`, `severity`, `target`, `confidence`, `reason`, `manipulation`. `id` must equal the nonce. Anything else → `invalid-response`.

### 14.4 Judges

- `openAICompatible`: Chat Completions, with a strict `json_schema` by default, or `json_object` or `none`. A refusal → a declined result (violation, confidence 0.5).
- Presets: `groq`, `openrouter`, `openai`.
- `gemini`: `generateContent` with `responseSchema` in Gemini's dialect and its content filters off. A block → a declined result.
- `customJudge(id, fn)`: results validated like an LLM's.
- No model is built in.
- Every adapter takes an optional `fetch` (`FetchLike`); `FetchInit` is assignable to every runtime's `RequestInit`.

HTTP failures become JudgeErrors:

| Failure | Kind | Retryable |
|---|---|---|
| 429 | `rate-limited` | yes |
| 5xx, network error | `error` | yes |
| other 4xx | `error` | no |
| a body that is not JSON | `invalid-response` | no |

### 14.5 Portability

- Uses only `fetch`, `AbortController`, `crypto.subtle`, `crypto.getRandomValues`, `TextEncoder` and timers. All are typed structurally in `src/ai/runtime.ts`, so the package's declarations need no DOM or Node types.
- No `process.env`: keys are passed in.

### 14.6 Evaluation

- `eval/cases/*.jsonl` holds labeled cases.
- `npm run eval` (`vitest.eval.config.ts`) runs them through each Judge whose key is set. It is skipped unless `THAMEN_EVAL=1`, and it never runs in `npm test`. A manual GitHub workflow runs it with repository secrets.
- The recommended $0 setup: Gemini `gemini-3.5-flash-lite` (free tier) as primary, Groq `openai/gpt-oss-20b` or `openai/gpt-oss-120b` (free tier) as fallback. `openai/gpt-oss-safeguard-20b` is evaluated for comparison.
- CI tests the case files and metrics. It also checks that the `rules` and `mild-hint` tags agree with Layer 1.
