# A Match's Language is the rule set that caught it, not the word's origin

`lang` on a Match, and the per-Language toggles, refer to script plus rules (`bn` = Bengali script, `en` = Latin script with English rules, `banglish` = Latin script with Phonetic Folding), not to where the word comes from etymologically. So `ফাক` lives in the `bn` Lexicon and is still caught when `en` is turned off. Origin-based attribution was rejected: it would make toggles unpredictable for Code-switched text, and loanwords would need a defined home in two Lexicons at once.

## Consequences

Two Languages can match overlapping text, and so can a Phrase Entry and a single-word Entry. One deterministic order picks the winner, and `find()` returns only non-overlapping Matches:

1. Longest span.
2. Higher Severity.
3. Fewest Transformations.
4. `en` before `banglish` before `hinglish` before `bn`. `hinglish` (Romanized Hindi, added in v0.2) ranks after `banglish`, so a word both Lexicons hold keeps the `lang` it had before.

"Fewest Transformations" replaced an earlier rule, "unfolded beats folded". That rule could never fire, because English never applies Phonetic Folding.
