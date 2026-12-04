import { stripSymbols as importedStripSymbols } from './candidates';
import type { LanguageIndex } from './index-build';
import { mayContain as importedMayContain } from './key-filter';
import type { Word } from './segment';
import type { LangId, Match } from './types';

/**
 * Module-local copies of imported bindings used once per Word. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const stripSymbols = importedStripSymbols;
const mayContain = importedMayContain;

/** Collects the Words on each Language's Allowlist, then drops the Matches inside them. */
export interface AllowedWords {
  /** Records `word` if it is on the Allowlist of a Language its script is routed to. */
  see(word: Word): void;
  /** The Matches not fully inside an allowed Word of their Language, in order. */
  drop(matches: readonly Match[]): Match[];
}

/**
 * Allowlist (spec §5.11.1): drops every candidate Match that lies fully inside the span of a
 * Word on its Language's Allowlist. A Word is on it when its text, or its text with
 * Wildcards and leet symbols stripped, is listed, so `#scunthorpe` is allowed too. A Match
 * over several Words is not inside any one of them, so one allowed Word inside it does not
 * cancel it. Words are seen one at a time and only allowed spans are kept, so `find` need
 * not hold every Word; the cost is linear in the input (ADR-0004).
 */
export function allowedWords(indexes: readonly LanguageIndex[], inputLength: number): AllowedWords {
  const checked = indexes.filter((index) => index.allow.size > 0);
  /** Per checked index: furthest[i] is the furthest end of an allowed Word starting at i. */
  const furthest: (Int32Array | undefined)[] = checked.map(() => undefined);
  return {
    see(word: Word): void {
      for (let k = 0; k < checked.length; k++) {
        const index = checked[k] as LanguageIndex;
        if (word.script !== index.script || !isAllowed(word.text, index)) continue;
        let reach = furthest[k];
        if (reach === undefined) {
          reach = new Int32Array(inputLength + 1).fill(-1);
          furthest[k] = reach;
        }
        reach[word.start] = Math.max(reach[word.start] as number, word.end);
      }
    },
    drop(matches: readonly Match[]): Match[] {
      if (matches.length === 0) return [];
      // A later index of the same Language replaces an earlier one, as each Language has
      // one Allowlist.
      const reach = new Map<LangId, Int32Array>();
      for (let k = 0; k < checked.length; k++) {
        const spans = furthest[k];
        if (spans === undefined) continue;
        // spans[i]: the furthest end of an allowed Word that starts at or before i.
        for (let i = 1; i <= inputLength; i++) {
          spans[i] = Math.max(spans[i] as number, spans[i - 1] as number);
        }
        reach.set((checked[k] as LanguageIndex).lang, spans);
      }
      if (reach.size === 0) return [...matches];
      return matches.filter((match) => {
        const spans = reach.get(match.lang);
        return spans === undefined || (spans[match.start] as number) < match.end;
      });
    },
  };
}

function isAllowed(text: string, index: LanguageIndex): boolean {
  if (mayContain(index.allowFilter, text) && index.allow.has(text)) return true;
  const stripped = stripSymbols(text);
  return stripped !== text && mayContain(index.allowFilter, stripped) && index.allow.has(stripped);
}
