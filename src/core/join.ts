import { clusterEnd as importedClusterEnd } from './cluster';
import type { Script, Word } from './segment';
import type { Transformation } from './types';

/**
 * Module-local copies of imported bindings used once per Word. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const clusterEnd = importedClusterEnd;

/**
 * Cross-Word joining needs at least this many single-Cluster Words in a row. Latin needs 3,
 * so `I a m` style runs stay apart; a Bengali Cluster carries more, so 2 suffice (`মা গি`).
 */
const MIN_RUN: Readonly<Record<Script, number>> = { latin: 3, bengali: 2 };

/** Transformations of a joined Word whose Words had none; shared, as nothing mutates it. */
const JOIN_SEPARATED: readonly Transformation[] = ['join-separated'];

/** Receives each joined Word in turn. */
type Visit = (word: Word) => void;

/** Joined Words for separator evasion (spec §5.6). */
export function joinedWords(input: string, words: readonly Word[], maxJoinLength: number): Word[] {
  const result: Word[] = [];
  forEachJoinedWord(input, words, maxJoinLength, (word) => result.push(word));
  return result;
}

/**
 * Visits the joined Words for separator evasion (spec §5.6), in the order `joinedWords`
 * lists them, without holding them: a run of spaced letters yields many.
 */
export function forEachJoinedWord(
  input: string,
  words: readonly Word[],
  maxJoinLength: number,
  visit: Visit,
): void {
  const intact: Word[] = [];
  for (const word of words) if (!word.sub && word.joined !== true) intact.push(word);
  joinInChunks(intact, visit);
  joinAcrossWords(input, intact, maxJoinLength, visit);
}

/**
 * In-Chunk joining: the Words of one Segment, split only by in-word symbols, joined into
 * one Word over the Segment's core.
 */
function joinInChunks(words: readonly Word[], visit: Visit): void {
  let from = 0;
  for (let to = 1; to <= words.length; to++) {
    if (to < words.length && (words[to] as Word).segment === (words[from] as Word).segment)
      continue;
    if (to - from < 2) {
      from = to;
      continue;
    }
    let text = '';
    const applied: Transformation[] = [];
    for (let i = from; i < to; i++) {
      text += (words[i] as Word).text;
      addKinds(applied, words[i] as Word);
    }
    visit(joined(words, from, to, text, [...applied, 'strip-symbols']));
    from = to;
  }
}

/**
 * Cross-Word joining: every sub-run of at least MIN_RUN consecutive single-Cluster Words
 * of one script, with a short gap of whitespace or punctuation between each pair. A
 * sub-run longer than `maxJoinLength` could never hit an index key, so it is skipped; this
 * bounds the work per Word and keeps matching linear (ADR-0004).
 */
function joinAcrossWords(
  input: string,
  words: readonly Word[],
  maxJoinLength: number,
  visit: Visit,
): void {
  let run: Word[] = [];
  const flush = (): void => {
    const minRun = MIN_RUN[(run[0] as Word | undefined)?.script ?? 'latin'];
    if (run.length >= minRun) {
      for (let from = 0; from < run.length; from++) {
        // The longest sub-run from `from`; each shorter one is a prefix of its text.
        let longest = '';
        let last = from;
        while (
          last < run.length &&
          longest.length + (run[last] as Word).text.length <= maxJoinLength
        ) {
          longest += (run[last] as Word).text;
          last++;
        }
        if (last - from < minRun) continue;
        let length = 0;
        const applied: Transformation[] = [];
        for (let to = from + 1; to <= last; to++) {
          const word = run[to - 1] as Word;
          length += word.text.length;
          addKinds(applied, word);
          if (to - from >= minRun) {
            const kinds: readonly Transformation[] =
              applied.length === 0 ? JOIN_SEPARATED : [...applied, 'join-separated'];
            visit(joined(run, from, to, longest.slice(0, length), kinds));
          }
        }
      }
    }
    run = [];
  };
  for (const word of words) {
    if (clusterEnd(word.text, 0) !== word.text.length) {
      flush();
      continue;
    }
    const previous = run[run.length - 1];
    if (
      previous !== undefined &&
      (previous.script !== word.script || !isShortGap(input, previous.end, word.start))
    ) {
      flush();
    }
    run.push(word);
  }
  flush();
}

/**
 * A gap between joinable Words: only whitespace and punctuation, with no run of either
 * longer than 2 characters and at most 2 runs of each, so `b - a` joins but `b   a` does not.
 */
const SHORT_GAP = /^(?:\s{1,2}(?:\p{P}{1,2}\s{0,2})?|\p{P}{1,2}(?:\s{1,2}(?:\p{P}{1,2})?)?)$/u;
/** The longest gap SHORT_GAP can match: 6 characters, each at most 2 UTF-16 units. */
const MAX_GAP = 12;

function isShortGap(input: string, from: number, to: number): boolean {
  if (to - from === 1 && input.charCodeAt(from) === 0x20) return true;
  return to - from <= MAX_GAP && SHORT_GAP.test(input.slice(from, to));
}

/** Adds a Word's Transformations to `applied`, each once, in order of first use. */
function addKinds(applied: Transformation[], word: Word): void {
  for (const kind of word.transformations) if (!applied.includes(kind)) applied.push(kind);
}

/** The joined Word over words[from, to), whose texts joined give `text`. */
function joined(
  words: readonly Word[],
  from: number,
  to: number,
  text: string,
  transformations: readonly Transformation[],
): Word {
  const first = words[from] as Word;
  return {
    text,
    start: first.start,
    end: (words[to - 1] as Word).end,
    script: first.script,
    transformations,
    segment: first.segment,
    sub: false,
    joined: true,
  };
}
