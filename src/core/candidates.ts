import { clusters } from './cluster';
import type { Word } from './segment';
import type { Transformation } from './types';

/** One normalized spelling of a Word, looked up against the Lexicons (spec §5.5). */
export interface Candidate {
  text: string;
  /** Transformations that produced the Candidate, one per kind applied. */
  transformations: Transformation[];
}

/**
 * One way to apply a Transformation kind to a Candidate's text, given the Word it came from.
 * Returns the text unchanged when the kind does not apply.
 */
type Step = (text: string, word: string) => string;

/** Stands for one hidden letter in a `wildcard` Candidate; never part of a Word. */
export const WILDCARD = '?';

/** Each Word yields at most this many surface Candidates (spec §5.5, ADR-0004). */
const MAX_CANDIDATES = 8;

const STRETCH = /(\p{L})\1{2,}/gu;
/** A run of one repeated mark; Bengali collapses it to one mark without a Transformation. */
const REPEATED_MARK = /(\p{M})\1+/gu;
const DUAL_ROLE = /[!|@]/;
const LATIN_LETTERS = /(?=\p{L})\p{Script=Latin}/gu;
const WILDCARD_RUNS = /[*#_]+/g;
const LEET: Readonly<Record<string, string>> = {
  '0': 'o',
  '!': 'i',
  '|': 'l',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  $: 's',
  '7': 't',
};

/**
 * Stages in the order they are applied. Each stage lists alternative Steps, at most one of
 * which goes into a Candidate, so `strip-symbols` and `wildcard` are never combined.
 */
const STAGES: readonly (readonly (readonly [Transformation, Step])[])[] = [
  [
    ['leet', leet('i')],
    ['leet', leet('l')],
  ],
  [
    ['strip-symbols', stripSymbols],
    ['wildcard', wildcard],
  ],
  [
    ['stretch', (text) => text.replace(STRETCH, '$1$1')],
    ['stretch', (text) => text.replace(STRETCH, '$1')],
  ],
];

/** Leetspeak reading with every `1` read as `one` (spec §5.5). */
function leet(one: 'i' | 'l'): Step {
  return (text) =>
    text.replace(/[01!|3-57@$]/g, (unit) => (unit === '1' ? one : (LEET[unit] as string)));
}

/**
 * Removes Wildcards and leet symbols, but keeps a leading or trailing run of `! | @`: edge
 * sub-Words already give the punctuation reading of those runs (spec §5.3, §5.5).
 */
export function stripSymbols(text: string): string {
  let from = 0;
  while (from < text.length && DUAL_ROLE.test(text[from] as string)) from++;
  let to = text.length;
  while (to > from && DUAL_ROLE.test(text[to - 1] as string)) to--;
  const core = text.slice(from, to).replace(/[*#_@$!|]/g, '');
  return text.slice(0, from) + core + text.slice(to);
}

/**
 * Reads each Wildcard as one hidden letter. The Word needs at least 2 real Latin letters
 * and exactly one contiguous run of Wildcards (spec §5.5).
 */
function wildcard(text: string, word: string): string {
  if ((word.match(LATIN_LETTERS) ?? []).length < 2) return text;
  if ((text.match(WILDCARD_RUNS) ?? []).length !== 1) return text;
  return text.replace(/[*#_]/g, WILDCARD);
}

/** Surface Candidates of a Word, in increasing order of Transformation count (spec §5.5). */
export function surfaceCandidates(word: Word): Candidate[] {
  const base = word.script === 'bengali' ? word.text.replace(REPEATED_MARK, '$1') : word.text;
  let all: Candidate[] = [{ text: base, transformations: word.transformations }];
  // Joined Words get no further surface Transformations (spec §5.6).
  if (word.joined === true) return all;
  if (word.script === 'bengali') {
    for (const keep of [2, 1]) {
      const text = collapseClusterRuns(base, keep);
      if (text !== base) all.push({ text, transformations: [...word.transformations, 'stretch'] });
    }
    return all;
  }
  // At most 3 × 3 × 3 combinations, so the work per Word is bounded (ADR-0004).
  for (const stage of STAGES) {
    const next = [...all];
    for (const candidate of all) {
      for (const [kind, step] of stage) {
        const text = step(candidate.text, word.text);
        if (text === candidate.text) continue;
        next.push({ text, transformations: [...candidate.transformations, kind] });
      }
    }
    all = next;
  }
  // Stable sort: ties keep stage order. A spelling keeps its fewest Transformations.
  all.sort((a, b) => a.transformations.length - b.transformations.length);
  const seen = new Set<string>();
  const result: Candidate[] = [];
  for (const candidate of all) {
    if (seen.has(candidate.text)) continue;
    seen.add(candidate.text);
    result.push(candidate);
    if (result.length === MAX_CANDIDATES) break;
  }
  return result;
}

/** Collapses every run of 3 or more identical Clusters to `keep` Clusters (spec §5.5). */
function collapseClusterRuns(text: string, keep: number): string {
  const parts = clusters(text);
  let result = '';
  let i = 0;
  while (i < parts.length) {
    let end = i + 1;
    while (end < parts.length && parts[end] === parts[i]) end++;
    result += (parts[i] as string).repeat(end - i >= 3 ? keep : end - i);
    i = end;
  }
  return result;
}
