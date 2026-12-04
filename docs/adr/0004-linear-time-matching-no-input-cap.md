# Matching time grows linearly with input length; the library sets no input-size limit

Matching time must grow linearly with input length. The rules that guarantee this:

- Each word produces at most 8 Candidates.
- Each Candidate gets a fixed maximum number of suffix-stripping attempts.
- Embedded Entries are found with an Aho-Corasick automaton.
- Joined runs of separated letters are checked only up to the longest Root's length plus the longest stack of suffixes.
- The extra split reading at `! | @` is bounded by word length.
- No regex can backtrack exponentially.

Because of this guarantee, the library does not cap input size; callers choose their own limit. Any feature that would break linearity is rejected, even if it would catch more evasions. Examples are unbounded fuzzy or edit-distance matching, and checking every substring of a joined run. A fuzz test in CI enforces the guarantee.
