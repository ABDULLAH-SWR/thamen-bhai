# Idioms are anchored Phrase Entries; intent belongs to the AI layer

Some insults are built from words that are harmless alone, such as `gusti mari` / `গুষ্টি মারি` ("[I'll] hit your clan"). The deterministic matcher catches them as Phrase Entries, and only when the phrase starts with an **anchor**: a word that is almost only used in curses (`gusti`, `গুষ্টি`, `choddo gusti`), or a second-person pronoun with an object marker (`tor … re`, `teri maa ki`). Kin terms such as `ma` or `bap` combined with an everyday verb such as `mara` are never listed.

## Considered Options

- **A slot grammar (`[target] + [abusive verb]`) in the engine**: one rule would cover many phrases. But the verbs are everyday words: `mosha mari` (kill a mosquito), `goal mari` and `amar ma mara gese` (my mother passed away). False positives would return, and the Allowlist would grow without bound, which ADR-0001 rejects.
- **Anchored Phrase Entries with Variants** (chosen): explicit, reviewable per Entry, and covered by the existing fixture and False-positive checks. Phonetic and Bangla Folding keep the number of Variants small (`gushti` and `gusti` are one key; so are `গুষ্টি` and `গুস্টি`).

## Consequences

- Deciding whether an unanchored phrase is abusive is a matter of intent. That belongs to the optional AI layer (`thamen-bhai/ai`, ADR-0006), not to the deterministic matcher.
- The Phrase index stays keyed by its first word. While each first word has only a few Phrases, the work per Word stays constant (ADR-0004). If one first word ever has more than about 50 Phrases, replace the lists with a word trie.
- Every anchored family adds False-positive samples for its everyday verbs (`mosha mari`, `মশা মারি`, `amar ma mara gese`).
