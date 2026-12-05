# Contributing to thamen-bhai

> **Content warning:** this guide, the Lexicons under `src/lexicon/` and the test fixtures contain profanity and slurs in Bangla, Banglish, Hinglish and English, quoted so the library can find them.

Thank you for helping. The most valuable contribution is Lexicon work from native speakers of Bangla: new Entries, better Severity and Category choices, and innocent words that the library wrongly matches.

Quoting profanity and slurs is fine here **only** for Lexicon curation, fixtures and false-positive work. Using them against anyone breaks the [Code of Conduct](CODE_OF_CONDUCT.md).

The terms in this guide (Entry, Root, Variant, Match, Cluster, …) are defined in [CONTEXT.md](CONTEXT.md). The full design is in [docs/spec.md](docs/spec.md), and the decisions behind it are in [docs/adr/](docs/adr/).

## Licensing: original work only

thamen-bhai is MIT-licensed, and every Lexicon must stay MIT-compatible.

- **Never copy from another word list**, in bulk or entry by entry, unless its license is compatible with MIT and you say so in the pull request. Many public lists are not: for example the LDNOOBW lists are CC-BY-4.0, and several others are GPL. Copying from them is not allowed.
- **Cross-checking is fine.** You may look at other lists to find gaps in ours. Then write each Entry yourself, from your own knowledge of the language.
- **Every Lexicon file starts with a provenance header.** Keep it, and name any list you cross-checked against in the last line:

  ```ts
  // Lexicon: bn/insult
  // Content warning: this file contains offensive language by design.
  // Provenance: original work by contributors (see git history).
  // Cross-checked against (never copied from): none
  ```

A test fails if a Lexicon or `allow.ts` file is missing this header.

## Ways to help

- **Report a false positive:** innocent text that the library matches. Use the [False positive report](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=false_positive.yml) template.
- **Request a Lexicon change:** a missed word, or a wrong Severity or Category. Use the [Lexicon addition / change request](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=lexicon_request.yml) template.
- **Report a bug:** a crash, a type error, or a packaging or runtime problem. Use the [Bug report](https://github.com/ABDULLAH-SWR/thamen-bhai/issues/new?template=bug_report.yml) template.
- **Report a security issue privately.** See [SECURITY.md](SECURITY.md).
- **Open a pull request.** The rest of this guide explains how.

## Development setup

Develop on Node 24, the version in `.nvmrc`. The package supports Node ≥ 20, and CI tests on Node 20, 22 and 24.

```sh
git clone https://github.com/ABDULLAH-SWR/thamen-bhai.git
cd thamen-bhai
nvm use        # or install Node 24 another way
npm ci
```

### Gates

CI runs these on every pull request. Run them before you push:

```sh
npm run lint           # biome ci: lint and format check
npm run typecheck      # tsc --noEmit
npm test               # vitest run: unit, fixtures, False-positive Suite, fuzz and package tests
npm run build          # tsdown: ESM, CJS and .d.ts into dist/
npm run check:package  # publint and attw on the packed tarball
```

Other scripts:

```sh
npm run format                 # fix formatting with Biome
npm run test:watch             # vitest in watch mode
npm run bench                  # find and createFilter benchmarks (informational, never blocks CI)
npm run test:runtime -- node   # install the packed tarball and run it (also bun, deno, workerd)
npm run sweep                  # collision sweep: 274k English words through the default Filter
npm run eval                   # live AI Judge eval; skipped unless THAMEN_EVAL=1 (see eval/README.md)
npm pack --dry-run             # the tarball ships only dist/, the READMEs, LICENSE and package.json
```

## Where things live

| Path | Contents |
|---|---|
| `src/lexicon/<lang>/<category>.ts` | Entries, one file per Category: `sexual`, `slur`, `insult`, `religious`, `bodily` |
| `src/lexicon/<lang>/allow.ts` | The Allowlist: only real collisions (see below) |
| `test/fixtures/<lang>/<category>.ts` | Positive sentences, keyed by Root, at least one per Entry |
| `test/false-positives/<lang>.txt` | The False-positive Suite: innocent text that must never match |
| `test/lexicon/` | Integrity tests that enforce the rules in this guide |

`<lang>` is `bn` (Bengali script), `banglish` (Bangla in Latin script), `hinglish` (Hindi in Latin script) or `en` (English). A word goes in the Language whose rules catch it, not the Language it comes from. English written in Bengali script, such as `ফাক`, goes in `bn`.

## Adding an Entry

An Entry is one Root with its Severity, Category and optional Variants:

```ts
{
  root: 'হারামজাদা',          // canonical spelling; whitespace makes it a Phrase Entry
  variants: ['হারামজাদি'],    // other spellings that fold to a different key
  severity: 'severe',         // 'mild' | 'moderate' | 'severe'
  category: 'insult',         // 'sexual' | 'slur' | 'insult' | 'religious' | 'bodily'
  embedded: true,             // optional: also match inside longer words (see below)
  suffixes: false,            // optional: match only uninflected forms
  note: 'Reviewer context.',  // optional: why the Entry looks the way it does
}
```

### Severity and Category

- `mild`: rude but common in casual speech (`shala`, `আবাল`, `damn`).
- `moderate`: clearly vulgar or insulting (`bal`, `হারামি`, `shit`).
- `severe`: the strongest profanity, and slurs (`khanki`, `মাদারচোদ`, `fuck`, `malaun`).

Categories: `sexual` for sexual acts, genitals and words for sex workers used as abuse; `slur` for attacks on ethnicity, race, religion, disability, sexuality, gender identity or class, such as `malaun` or `katmolla`; `insult` for insults aimed at a person, including compounds such as `khankir pola`; `religious` for blasphemy and religious oaths used as profanity, such as `goddamn`; `bodily` for excretion and crude body words.

When native speakers disagree on Severity, pick the higher one and say why in `note`.

### Do not list what the engine already catches

The engine folds spellings and strips suffixes, so most forms need no Entry of their own:

- **Banglish** keys are Phonetically Folded: `sh→s`, `kh→k`, `ch→c`, `bh→v`, `ph→f`, `aa→a`, `ee→i`, `ii→i`, `oo→u`, `uu→u`, `z→j`, `q→k`, `w→u`, word-final `y→i`, and doubled consonants become single. So `shala`, `sala` and `shalla` are one key, and so are `bhoda` and `voda`. Banglish suffixes (`-gulo -gula -der -er -ta -ti -ke -re -ra -r`) are stripped, so `magi` also catches `magir`, `magigula` and `magigular`.
- **Bangla** keys are Bangla-Folded: `ী→ি`, `ূ→ু`, `শ/ষ→স`, `ণ→ন`, bare `য→জ`, `ঁ` dropped, `ৎ→ত্`. So `মাগি` and `মাগী` are one key. Bangla suffixes (`-গুলোর -গুলো -য়ের -দের -ের -টা -টি -কে -রে -রা -র`) are stripped, so `মাগি` also catches `মাগির` and `মাগিগুলো`.
- **English** suffixes (`-ers -ing -ies -es -ed -er -in -s -y`) are stripped, so `bitch` catches `bitches`, `bitching` and `bitchy`.
- Leetspeak (`sh1t`), stretched letters (`fuuuck`), Wildcards (`f*ck`), separated letters (`b.a.l.e.r`, `মা গি`) and look-alike letters are handled for every Entry.

Add a Variant only for a spelling that folds to a **different** key, such as `beissa` next to `beshya`, or `ল্যাওড়া` next to `লেওড়া`. A test fails when two spellings in one Language share a key.

### Phrase Entries

A Phrase Entry is two to four words that are offensive only together: `khankir pola`, `তোর মায়েরে চুদি`, `son of a bitch`. Each word is folded like a single word, and only the last word may carry a suffix.

An idiom made of words that are harmless alone, such as `gusti mari`, is listed only when it is **anchored**. Its first word must be almost only used in curses (`gusti`, `গুষ্টি`), or be a second-person pronoun with an object marker (`tor … re`, `teri maa ki`). Never list a kin term with an everyday verb: `ma mara` means "mother died". Add the everyday uses of the verb to the False-positive Suite (ADR-0005).

### `suffixes: false`

Use it when suffix stripping turns everyday words into Matches. In the shipped Lexicons, `ass` opts out because stacked stripping reads `assess` as `ass`, and `ফাক` opts out so `ফাঁকের` (of the gap) stays clean. List the inflected forms you still want as Variants.

### Embedded Entries

By default a Root matches whole words only. That is what keeps `bal` out of `Iqbal` and `balcony`. An Embedded Entry (`embedded: true`) also matches inside longer words, which catches compounds such as `khankimagi`, `motherfucker` or `চুদাচুদি` without listing each one. It is also the main way false positives come back, so:

- The Root must have at least **4 Latin letters** or **2 Bengali Clusters**. `createFilter` throws otherwise.
- The Root must be unambiguous: no common word in any of the four Languages may contain it. `চোদ` is **not** Embedded, because `চোদ্দ` (fourteen) contains it; `চুদ` is. `shit` is not Embedded, because `shitake` contains it.
- Every pull request that adds `embedded: true` under `src/lexicon/` fails the **Embedded review** check until a reviewer adds the label **`lexicon:embedded-approved`**. Explain in the pull request which words you checked.

## Fixtures

Every Entry needs at least one positive sentence in `test/fixtures/<lang>/<category>.ts`, keyed by its Root. With the default Filter, `find` must return a Match with that Root and Language:

```ts
export default {
  magi: ['magi ta ke dekh', 'magir moto kotha'],
  'খানকির পোলা': ['খানকির পোলা', 'খানকির ছেলে'],
} satisfies Record<string, readonly string[]>;
```

Use realistic sentences, and add one per Variant or evasion you care about. Fixtures live in `test/`, so they never ship in the package.

## The False-positive Suite

`test/false-positives/<lang>.txt` holds innocent text, one sample per line (`#` starts a comment). With the default Filter, `find` must return nothing for every line. It covers all 64 districts in both scripts, places, common names, food and everyday words, and English Scunthorpe traps.

Add to it whenever you add an Entry. Think about what your Root looks like after folding and suffix stripping. For example, `bal` + `-ti` is `balti` (bucket), English `ball` folds to `bal`, and `বাল` + `-কে` is `বালকে` (to the boy). If you find a real sentence the library wrongly matches, adding it here is a welcome pull request by itself.

## The Allowlist (`allow.ts`)

An allowed word cancels every Match inside it. `allow.ts` holds **only real collisions**: words that an Embedded Entry, suffix stripping or folding would match otherwise. Examples are `scunthorpe` (en), `balti` and `coda` (banglish), and `ফাঁক` and `বালকে` (bn).

A word that the engine does not match anyway, such as `Iqbal` or `global`, belongs in the False-positive Suite, not here. A test removes each `allow.ts` word in turn and fails unless some Suite sample then matches. So every allowed word must also be in the Suite.

Before allowlisting, ask whether `suffixes: false` or dropping `embedded` fixes the collision more cleanly.

## Pull request checklist for Lexicon changes

- [ ] Entries are your own work, and the provenance header names any list you cross-checked.
- [ ] Every new Entry has a fixture.
- [ ] You added the innocent words your change could hit to the False-positive Suite.
- [ ] `allow.ts` holds only real collisions.
- [ ] `npm run sweep` reports no unreviewed collision (Latin-script Entries).
- [ ] New Embedded Entries are explained, for the `lexicon:embedded-approved` review.
- [ ] `npm test`, `npm run lint` and `npm run typecheck` pass.
- [ ] A changeset is included (see below).

The [pull request template](.github/PULL_REQUEST_TEMPLATE.md) repeats this checklist.

## Changesets and releases

Every pull request that changes behavior or a Lexicon needs a changeset. Changes to docs, tests or CI alone do not.

```sh
npx changeset
```

Choose `thamen-bhai`, pick the bump, and write one line for the changelog from a user's point of view. Commit the new file in `.changeset/` with your change.

Pick the bump by this policy:

| Change | Bump |
|---|---|
| Adding or removing Lexicon Entries | minor |
| A normalization fix that only removes false positives | patch |
| A default behavior change that matches more text | minor, with a changelog note |
| A change to the public API shape | major |

Releases go through `.github/workflows/release.yml`. While changesets are pending on `main`, it keeps a version pull request open, which bumps `package.json` and updates `CHANGELOG.md`. Merging that pull request publishes to npm through trusted publishing (OIDC), with provenance; no npm token is stored.

## Commit messages

Use the Conventional Commits style seen in `git log`, such as `feat(lexicon): …`, `fix(core): …` or `docs: …`. Say why, not only what.
