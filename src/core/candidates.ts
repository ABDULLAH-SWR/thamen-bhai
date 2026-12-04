import { clusterEnd as importedClusterEnd } from './cluster';
import type { Word } from './segment';
import type { Transformation } from './types';

/**
 * Module-local copies of imported bindings used once per Cluster. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const clusterEnd = importedClusterEnd;

/** One normalized spelling of a Word, looked up against the Lexicons (spec §5.5). */
export interface Candidate {
  text: string;
  /** Transformations that produced the Candidate, one per kind applied. */
  transformations: readonly Transformation[];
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
/** Units that strip-symbols removes: `* # _ @ $ ! |`. */
const SYMBOL = unitSet('*#_@$!|');
/** Units that leet reads as letters. */
const LEET_UNITS = unitSet('01!|3457@$');
/** `* # _` */
const WILDCARDS = unitSet('*#_');
/** Units that leet, strip-symbols or wildcard can change; without one, only stretch applies. */
const LEET_OR_SYMBOL = unitSet('01!|3457@$*#_');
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
    ['stretch', (text) => (hasTripleUnit(text) ? text.replace(STRETCH, '$1$1') : text)],
    ['stretch', (text) => (hasTripleUnit(text) ? text.replace(STRETCH, '$1') : text)],
  ],
];

/** Leetspeak reading with every `1` read as `one` (spec §5.5). */
function leet(one: 'i' | 'l'): Step {
  return (text) =>
    hasUnitIn(text, LEET_UNITS)
      ? text.replace(/[01!|3-57@$]/g, (unit) => (unit === '1' ? one : (LEET[unit] as string)))
      : text;
}

/**
 * Removes Wildcards and leet symbols, but keeps a leading or trailing run of `! | @`: edge
 * sub-Words already give the punctuation reading of those runs (spec §5.3, §5.5).
 */
export function stripSymbols(text: string): string {
  if (!hasUnitIn(text, SYMBOL)) return text;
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
  if (!hasUnitIn(text, WILDCARDS)) return text;
  if ((word.match(LATIN_LETTERS) ?? []).length < 2) return text;
  if ((text.match(WILDCARD_RUNS) ?? []).length !== 1) return text;
  return text.replace(/[*#_]/g, WILDCARD);
}

/** Surface Candidates of a Word, in increasing order of Transformation count (spec §5.5). */
export function surfaceCandidates(word: Word): Candidate[] {
  if (word.script === 'bengali') return bengaliCandidates(word);
  const base: Candidate = { text: word.text, transformations: word.transformations };
  // Joined Words get no further surface Transformations (spec §5.6).
  if (word.joined === true) return [base];
  if (!hasUnitIn(word.text, LEET_OR_SYMBOL)) {
    // Only stretch can change the Word, so the stages below would give these Candidates.
    if (!hasTripleUnit(word.text)) return [base];
    const two = word.text.replace(STRETCH, '$1$1');
    if (two === word.text) return [base];
    const transformations: readonly Transformation[] = [...word.transformations, 'stretch'];
    return [
      base,
      { text: two, transformations },
      { text: word.text.replace(STRETCH, '$1'), transformations },
    ];
  }
  let all: Candidate[] = [base];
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

/** A set of ASCII units, for `hasUnitIn`. */
function unitSet(units: string): Uint8Array {
  const set = new Uint8Array(0x80);
  for (let i = 0; i < units.length; i++) set[units.charCodeAt(i)] = 1;
  return set;
}

/** Whether `text` holds a unit of `set`: a plain loop, cheaper than a regex per Word. */
function hasUnitIn(text: string, set: Uint8Array): boolean {
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit < 0x80 && set[unit] === 1) return true;
  }
  return false;
}

/**
 * Whether three equal units follow each other, or a surrogate is past the start. A run of
 * 3 identical letters needs one or the other, so most Words skip the stretch regex.
 */
function hasTripleUnit(text: string): boolean {
  for (let i = 2; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdfff) return true;
    if (unit === text.charCodeAt(i - 1) && unit === text.charCodeAt(i - 2)) return true;
  }
  return false;
}

/** Whether two equal units follow each other, as a repeated mark needs. */
function hasDoubleUnit(text: string): boolean {
  for (let i = 1; i < text.length; i++) {
    if (text.charCodeAt(i) === text.charCodeAt(i - 1)) return true;
  }
  return false;
}

/** Bengali Candidates: repeated marks collapse uncounted; Cluster runs give stretch. */
function bengaliCandidates(word: Word): Candidate[] {
  const text = hasDoubleUnit(word.text) ? word.text.replace(REPEATED_MARK, '$1') : word.text;
  const all: Candidate[] = [{ text, transformations: word.transformations }];
  // Joined Words get no further surface Transformations (spec §5.6).
  if (word.joined === true) return all;
  const parts = clusterRuns(text);
  if (parts === undefined) return all;
  for (const keep of [2, 1]) {
    const collapsed = collapseClusterRuns(parts, keep);
    if (collapsed !== text) {
      all.push({ text: collapsed, transformations: [...word.transformations, 'stretch'] });
    }
  }
  return all;
}

/** The Clusters of `text`, if 3 or more identical Clusters follow each other. */
function clusterRuns(text: string): string[] | undefined {
  if (text.length < 3) return undefined;
  // Find a run first, comparing Clusters in place; most Words have none.
  let previousStart = 0;
  let previousEnd = clusterEnd(text, 0);
  let run = 1;
  for (let start = previousEnd; start < text.length && run < 3; ) {
    const end = clusterEnd(text, start);
    const same =
      end - start === previousEnd - previousStart &&
      text.startsWith(text.slice(previousStart, previousEnd), start);
    run = same ? run + 1 : 1;
    previousStart = start;
    previousEnd = end;
    start = end;
  }
  if (run < 3) return undefined;
  const parts: string[] = [];
  for (let start = 0; start < text.length; ) {
    const end = clusterEnd(text, start);
    parts.push(text.slice(start, end));
    start = end;
  }
  return parts;
}

/** Collapses every run of 3 or more identical Clusters to `keep` Clusters (spec §5.5). */
function collapseClusterRuns(parts: readonly string[], keep: number): string {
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
