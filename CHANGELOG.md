# thamen-bhai

## 0.1.2

### Patch Changes

- c3c1996: Catch more Bangla, Banglish and English profanity, and close four evasion gaps, without new false positives.
  
  - **Stretched Banglish vowels:** Phonetic Folding now also folds `ii→i` and `uu→u`, so `magii` matches `magi`. `maggi` stays allowed.
  - **Symbols around a word:** a leading or trailing `#`, `_`, `*` (or a stripped `@ $ ! |`) is no longer part of the Match. `clean('#bokachoda', { keepFirst: true })` now gives `#b********`.
  - **Latin diacritics and Zalgo text:** combining marks on Latin letters are removed before matching, so `bökächödä` and `f̸u̸c̸k̸` are caught. Bengali vowel signs and nukta are untouched.
  - **Bangla split by separators:** a vowel sign split off by `.`, `-` or a space is joined back, so `খ.া.ন.কি`, `ব-ো-ক-া-চ-ো-দ-া` and `খ া ন কি` are caught.
  - **Lexicon:** new Bangla, Banglish and English Entries and Variants, including `বোকচোদ`, `বাঞ্চোদ`, `চোদমারানি`, `চোদানির পোলা`, `গান্ডুমারা`, `ভোদাই`, `রান্ডি`, `বাঁড়া` and `গাঁড়` (only with chandrabindu), `bkcd`, `banchod`, `chodanir pola`, `chut`, `chutiya`, `bsdk`, `randi`, `wtf`, `stfu`, `fvck` and `btch`. Everyday words that collide with them (`বাড়া`, `গাড়`, `cut`, `cud`, `codas`, `Luca`, `Laura`, `Leura`) are on the Allowlist.

## 0.1.1

### Patch Changes

- 1acdc3b: Upgrade English and Bangla READMEs, add package homepage and keywords, and add issue/PR templates and security policy.

## 0.1.0

### Minor Changes

- 28dffac: Initial public release: Bangla, Banglish, and English profanity filtering with zero runtime dependencies.
