import { stripSymbols } from './candidates';
import type { LanguageIndex } from './index-build';
import type { Word } from './segment';
import type { LangId, Match } from './types';

/**
 * Allowlist (spec §5.11.1): drops every candidate Match that lies fully inside the span of a
 * Word on its Language's Allowlist. A Word is on it when its text, or its text with
 * Wildcards and leet symbols stripped, is listed, so `#scunthorpe` is allowed too. A Match over several Words is not inside any one of them,
 * so one allowed Word inside it does not cancel it. Linear in the input (ADR-0004).
 */
export function dropAllowed(
  matches: readonly Match[],
  words: readonly Word[],
  indexes: readonly LanguageIndex[],
  inputLength: number,
): Match[] {
  const reach = new Map<LangId, Int32Array>();
  for (const index of indexes) {
    if (index.allow.size === 0) continue;
    let furthest: Int32Array | undefined;
    for (const word of words) {
      if (word.script !== index.script || !isAllowed(word.text, index.allow)) continue;
      if (furthest === undefined) furthest = new Int32Array(inputLength + 1).fill(-1);
      furthest[word.start] = Math.max(furthest[word.start] as number, word.end);
    }
    if (furthest === undefined) continue;
    // furthest[i]: the furthest end of an allowed Word that starts at or before i.
    for (let i = 1; i <= inputLength; i++) {
      furthest[i] = Math.max(furthest[i] as number, furthest[i - 1] as number);
    }
    reach.set(index.lang, furthest);
  }
  if (reach.size === 0) return [...matches];
  return matches.filter((match) => {
    const furthest = reach.get(match.lang);
    return furthest === undefined || (furthest[match.start] as number) < match.end;
  });
}

function isAllowed(text: string, allow: ReadonlySet<string>): boolean {
  return allow.has(text) || allow.has(stripSymbols(text));
}
