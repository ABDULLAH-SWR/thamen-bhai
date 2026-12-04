import type { LanguageIndex, Phrase } from './index-build';
import type { Word } from './segment';
import type { Entry, Transformation } from './types';

/** A Phrase Entry found over consecutive Words. */
export interface PhraseHit {
  /** Start of the first Word in the original input. */
  start: number;
  /** End of the last Word in the original input. */
  end: number;
  entry: Entry;
  /** The matched Words' keys, separated by spaces. */
  candidate: string;
  /** Each kind applied to any Word, plus one `suffix` per suffix on the last Word. */
  transformations: Transformation[];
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
  const hit = (phrase: Phrase, path: readonly Word[], suffixes: number): void => {
    const kinds = new Set(path.flatMap((word) => word.transformations));
    if (path.some((word) => keyOf(word) !== (bases.get(word) ?? word.text))) {
      kinds.add(index.foldKind);
    }
    hits.push({
      start: (path[0] as Word).start,
      end: (path[path.length - 1] as Word).end,
      entry: phrase.entry,
      candidate: path.map(keyOf).join(' '),
      transformations: [...kinds, ...new Array<Transformation>(suffixes).fill('suffix')],
    });
  };
  /** `path` matched the first words of `phrase`; tries every Word that can come next. */
  const extend = (phrase: Phrase, path: readonly Word[]): void => {
    const next = path.length;
    for (const word of following(path[next - 1] as Word)) {
      if (next < phrase.words.length - 1) {
        if (keyOf(word) === phrase.words[next]) extend(phrase, [...path, word]);
        continue;
      }
      const suffixes = lastWordSuffixes(keyOf(word), phrase, index);
      if (suffixes !== undefined) hit(phrase, [...path, word], suffixes);
    }
  };
  for (const word of words) {
    for (const phrase of index.phrases.get(keyOf(word)) ?? []) extend(phrase, [word]);
  }
  return hits;
}

/** Only the last word of a Phrase may carry suffixes; returns how many, or undefined. */
function lastWordSuffixes(key: string, phrase: Phrase, index: LanguageIndex): number | undefined {
  const target = phrase.words[phrase.words.length - 1] as string;
  if (key === target) return 0;
  if (phrase.entry.suffixes === false) return undefined;
  let found: number | undefined;
  index.stems?.(key, (stem, suffixes) => {
    if (stem !== target) return false;
    found = suffixes;
    return true;
  });
  return found;
}
