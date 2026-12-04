import type { LanguageIndex, Phrase } from './index-build';
import type { Word } from './segment';
import type { Entry } from './types';

/** A Phrase Entry found over consecutive Words. */
export interface PhraseHit {
  /** Start of the first Word in the original input. */
  start: number;
  /** End of the last Word in the original input. */
  end: number;
  entry: Entry;
  /** Suffixes stripped from the last Word. */
  suffixes: number;
}

/** Words of a Phrase may be separated only by whitespace and punctuation (spec §5.10). */
const GAP = /[\s\p{P}]/u;

/**
 * Phrase Entries over consecutive Words (spec §5.10). `words` are the Words routed to the
 * Language, sub-Words included, so `bitch!` ends a Phrase through its edge sub-Word
 * `bitch` (spec §5.3). `bases` gives each Word's base Candidate.
 *
 * A Word is followed only while it matches the next word of a Phrase. Only a few readings
 * start at one position and a Phrase has at most 4 words, so the work stays linear
 * (ADR-0004).
 */
export function findPhrases(
  input: string,
  words: readonly Word[],
  bases: ReadonlyMap<Word, string>,
  index: LanguageIndex,
): PhraseHit[] {
  if (index.phrases.size === 0) return [];
  const keys = new Map<Word, string>();
  const keyOf = (word: Word): string => {
    let key = keys.get(word);
    if (key === undefined) {
      const base = bases.get(word) ?? word.text;
      key = index.fold === undefined ? base : index.fold(base);
      keys.set(word, key);
    }
    return key;
  };
  const startingAt = new Map<number, Word[]>();
  for (const word of words) {
    const bucket = startingAt.get(word.start);
    if (bucket === undefined) startingAt.set(word.start, [word]);
    else bucket.push(word);
  }
  /** Words that start after a non-empty gap of whitespace and punctuation after `word`. */
  const following = (word: Word): Word[] => {
    const result: Word[] = [];
    for (let at = word.end; ; at++) {
      if (at > word.end) result.push(...(startingAt.get(at) ?? []));
      if (at >= input.length || !GAP.test(input[at] as string)) return result;
    }
  };

  const hits: PhraseHit[] = [];
  /** `word` matched word `matched` of `phrase`; tries every Word that can come next. */
  const extend = (phrase: Phrase, first: Word, word: Word, matched: number): void => {
    const next = matched + 1;
    for (const candidate of following(word)) {
      if (next < phrase.words.length - 1) {
        if (keyOf(candidate) === phrase.words[next]) extend(phrase, first, candidate, next);
        continue;
      }
      const suffixes = lastWordSuffixes(keyOf(candidate), phrase, index);
      if (suffixes === undefined) continue;
      hits.push({ start: first.start, end: candidate.end, entry: phrase.entry, suffixes });
    }
  };
  for (const word of words) {
    for (const phrase of index.phrases.get(keyOf(word)) ?? []) extend(phrase, word, word, 0);
  }
  return hits;
}

/** Only the last word of a Phrase may carry suffixes; returns how many, or undefined. */
function lastWordSuffixes(key: string, phrase: Phrase, index: LanguageIndex): number | undefined {
  const target = phrase.words[phrase.words.length - 1] as string;
  if (key === target) return 0;
  if (phrase.entry.suffixes === false) return undefined;
  return index.stems?.(key).find((stem) => stem.text === target)?.suffixes;
}
