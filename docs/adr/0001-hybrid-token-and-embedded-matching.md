# Hybrid matching: whole-word lookup by default, inside-word only for Embedded Entries

Matching is by whole word by default: each word becomes Candidates that are looked up in a hash set, so short Roots like `bal` never fire inside `global`, `Iqbal` or `balcony`. Entries marked as Embedded also match inside larger words. This catches compounds such as `motherfucker` and agglutinated Bangla forms such as `চুদাচুদি` without listing each one.

## Considered Options

- **Whole-word lookup only**: almost no false positives, but every compound must be listed, and Bangla joins word parts too freely for that to scale.
- **Substring scan over all Entries (Aho-Corasick)**: catches everything, but every Scunthorpe trap becomes an allowlist entry, and the allowlist grows without bound.

## Consequences

Whether an Entry is Embedded is a judgment made in the Lexicon, reviewed per Entry. Making a short Root Embedded is the main way false positives can come back. To limit that risk:

- An Embedded Root needs at least 4 Latin letters or 2 Bengali Clusters. This floor admits `fuck` and `চুদ` without exceptions.
- Every new Embedded Entry needs a reviewer sign-off label.
- Every Lexicon change must pass the false-positive suite in CI.

Whole-word matching already protects words like `global`, `balcony` and `Iqbal`. So the runtime Allowlist holds only real collisions. The large curated list of district names, personal names, food terms and Scunthorpe traps is a false-positive test suite, not runtime data.
