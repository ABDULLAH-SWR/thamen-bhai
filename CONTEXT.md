# thamen-bhai

Profanity detection for Bangla, English and Banglish text, including code-switched text that mixes all three. Scope is profanity and slurs only; contact info, spam and threats are out of scope.

## Languages

**Language**:
One of `bn`, `en` or `banglish`: a script plus a set of matching rules, not the origin of a word. A word belongs to the Language whose rules catch it, so `ফাক` (an English word in Bengali script) is `bn`.
_Avoid_: locale, origin language

**Bangla** (`bn`):
Text in Bengali script, matched with Bengali inflection rules.
_Avoid_: Bengali (as a Language name)

**English** (`en`):
Latin-script text matched with English inflection rules and no Phonetic Folding.

**Banglish** (`banglish`):
Bangla written in Latin script, matched with Phonetic Folding and Bangla suffixes on Latin stems.
_Avoid_: romanized Bangla, transliteration

**Code-switched text**:
Text that mixes more than one Language, possibly within one sentence.
_Avoid_: mixed text

## Lexicon

**Lexicon**:
The set of Entries for one Language.
_Avoid_: wordlist, dictionary, blacklist

**Entry**:
One profane Root with its Severity, Category and Variants.
_Avoid_: word, term, bad word

**Root**:
The canonical spelling of an Entry, before inflection.
_Avoid_: stem, base word

**Variant**:
An alternative spelling of a Root listed explicitly on its Entry, such as `fuk` for `fuck`.
_Avoid_: alias, misspelling

**Phrase Entry**:
An Entry of two to four words that is offensive only as a whole, such as `khankir pola`.
_Avoid_: multi-word term, n-gram

**Embedded Entry**:
An Entry long and unambiguous enough to match inside a larger word, not only as a whole word.
_Avoid_: substring word, wildcard entry

**Severity**:
How offensive an Entry is: `mild`, `moderate` or `severe`.
_Avoid_: level, score

**Category**:
The kind of offense an Entry is: `sexual`, `slur`, `insult`, `religious` or `bodily`.
_Avoid_: type, tag

**Allowlist**:
Words that cancel every Match inside them. It holds only real collisions with an Entry, not every word that merely looks risky.
_Avoid_: whitelist, safelist, exceptions

**False-positive Suite**:
Curated innocent text (districts, personal names, food terms, Scunthorpe traps) that no Lexicon change may match.
_Avoid_: allowlist (that is runtime data; this is test data)

## Matching

**Filter**:
A configured, immutable detector: which Languages are on, plus Severity and Category limits and any extra Entries or allowed words.
_Avoid_: censor, moderator, checker

**Match**:
One occurrence of an Entry in the input, located by its span in the original text and attributed to one Language.
_Avoid_: hit, violation, flag

**Candidate**:
One normalized spelling of an input word that is looked up against the Lexicons. One word can yield several Candidates.
_Avoid_: variant (reserved for Lexicon spellings)

**Phonetic Folding**:
Banglish-only merging of spellings that sound the same, such as `aa`/`a`, `sh`/`s` and `kh`/`k`.
_Avoid_: normalization (broader), stemming

**Transformation**:
One change that produced a Candidate from the input word: leetspeak, collapsing a repeated letter, suffix stripping, a folding, joining separated letters, or a wildcard. Fewer Transformations means a more exact Match.
_Avoid_: edit, rewrite

**Bangla Folding**:
Bangla-only merging of spellings that people commonly confuse, such as `ি`/`ী`, `শ`/`ষ`/`স` and `ন`/`ণ`.
_Avoid_: Phonetic Folding (that is Banglish only), spell correction

**Wildcard**:
A masking character (`*`, `#`, `_`) inside a Latin word that stands in for one hidden letter, as in `f*ck`.
_Avoid_: mask (that is what `clean()` writes)

**Separator**:
Whitespace or ordinary punctuation between the letters of a Match, such as the dots in `b.a.l.e.r`. `clean()` keeps Separators; it masks letters, digits, Wildcards, leetspeak symbols and emoji.
_Avoid_: delimiter, noise

**Exclusion**:
A Root that a Filter removes from the built-in Lexicons, for platforms that accept that word.
_Avoid_: unban, allow (an allowed word cancels Matches inside it; an Exclusion removes an Entry)

**Cluster**:
One visible character as a reader sees it. In Bengali script this is a base letter together with its vowel signs, hasanta and joined consonants.
_Avoid_: character, grapheme, code point
