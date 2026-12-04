import { clusters } from './cluster';
import type { Script, Word } from './segment';
import type { Transformation } from './types';

/**
 * Cross-Word joining needs at least this many single-Cluster Words in a row. Latin needs 3,
 * so `I a m` style runs stay apart; a Bengali Cluster carries more, so 2 suffice (`মা গি`).
 */
const MIN_RUN: Readonly<Record<Script, number>> = { latin: 3, bengali: 2 };

/** Joined Words for separator evasion (spec §5.6). */
export function joinedWords(input: string, words: readonly Word[], maxJoinLength: number): Word[] {
  const intact = words.filter((word) => !word.sub && word.joined !== true);
  return [...joinInChunks(intact), ...joinAcrossWords(input, intact, maxJoinLength)];
}

/**
 * In-Chunk joining: the Words of one Segment, split only by in-word symbols, joined into
 * one Word over the Segment's core.
 */
function joinInChunks(words: readonly Word[]): Word[] {
  const result: Word[] = [];
  let group: Word[] = [];
  const flush = (): void => {
    if (group.length >= 2) result.push(join(group, 'strip-symbols'));
    group = [];
  };
  for (const word of words) {
    if (group.length > 0 && (group[0] as Word).segment !== word.segment) flush();
    group.push(word);
  }
  flush();
  return result;
}

/**
 * Cross-Word joining: every sub-run of at least MIN_RUN consecutive single-Cluster Words
 * of one script, with a short gap of whitespace or punctuation between each pair. A
 * sub-run longer than `maxJoinLength` could never hit an index key, so it is skipped; this
 * bounds the work per Word and keeps matching linear (ADR-0004).
 */
function joinAcrossWords(input: string, words: readonly Word[], maxJoinLength: number): Word[] {
  const result: Word[] = [];
  let run: Word[] = [];
  const flush = (): void => {
    const minRun = MIN_RUN[(run[0] as Word | undefined)?.script ?? 'latin'];
    for (let from = 0; from < run.length; from++) {
      let length = 0;
      for (let to = from + 1; to <= run.length; to++) {
        length += (run[to - 1] as Word).text.length;
        if (length > maxJoinLength) break;
        if (to - from >= minRun) result.push(join(run.slice(from, to), 'join-separated'));
      }
    }
    run = [];
  };
  for (const word of words) {
    const previous = run[run.length - 1];
    if (
      previous !== undefined &&
      (previous.script !== word.script || !isShortGap(input.slice(previous.end, word.start)))
    ) {
      flush();
    }
    if (clusters(word.text).length === 1) run.push(word);
    else flush();
  }
  flush();
  return result;
}

/**
 * A gap between joinable Words: only whitespace and punctuation, with no run of either
 * longer than 2 characters and at most 2 runs of each, so `b - a` joins but `b   a` does not.
 */
const SHORT_GAP = /^(?:\s{1,2}(?:\p{P}{1,2}\s{0,2})?|\p{P}{1,2}(?:\s{1,2}(?:\p{P}{1,2})?)?)$/u;

function isShortGap(gap: string): boolean {
  return SHORT_GAP.test(gap);
}

function join(group: readonly Word[], kind: Transformation): Word {
  const first = group[0] as Word;
  const last = group[group.length - 1] as Word;
  return {
    text: group.map((word) => word.text).join(''),
    start: first.start,
    end: last.end,
    script: first.script,
    transformations: [...new Set(group.flatMap((word) => word.transformations)), kind],
    segment: first.segment,
    sub: false,
    joined: true,
  };
}
