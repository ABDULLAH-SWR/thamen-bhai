/** A Candidate with suffixes stripped off. */
export interface Stem {
  text: string;
  /** How many suffixes were stripped; each counts as one `suffix` Transformation. */
  suffixes: number;
}

/** A Language's suffix rules (spec §5.7, §5.8). */
export interface SuffixRules {
  /**
   * Suffixes, longest first, already folded like index keys. A `[suffix, replacement]` pair
   * puts `replacement` back on the stem, as in `-ies` → `y`.
   */
  readonly suffixes: readonly (string | readonly [string, string])[];
  /** Whether `suffix` may be stripped from what is left, `stem`. Default: always. */
  readonly canStrip?: (stem: string, suffix: string) => boolean;
  /** Whether a stem is long enough to look up. */
  readonly isLongEnough: (stem: string) => boolean;
  /** Further stems to try after `stem`, once `suffix` is stripped. */
  readonly alternatives?: (stem: string, suffix: string) => readonly string[];
}

/** At most this many suffixes are stripped from one Candidate (spec §5.7, §5.8). */
const MAX_STACKED_SUFFIXES = 2;

/** The largest total length of the suffixes that can be stacked on one Candidate. */
export function stackedSuffixLength(rules: SuffixRules): number {
  let longest = 0;
  for (const rule of rules.suffixes) {
    longest = Math.max(longest, (typeof rule === 'string' ? rule : rule[0]).length);
  }
  return longest * MAX_STACKED_SUFFIXES;
}

/**
 * Stems of `text`, fewest stripped suffixes first. Each level tries every listed suffix once,
 * so the number of stems per Candidate is bounded (ADR-0004).
 */
export function stripSuffixes(text: string, rules: SuffixRules): Stem[] {
  const result: Stem[] = [];
  let level = [text];
  for (let suffixes = 1; suffixes <= MAX_STACKED_SUFFIXES; suffixes++) {
    const next = level.flatMap((word) => stripOne(word, rules));
    for (const stem of next) result.push({ text: stem, suffixes });
    level = next;
  }
  return result;
}

/** Stems of `text` with one suffix stripped, longest suffix first. */
function stripOne(text: string, rules: SuffixRules): string[] {
  const result: string[] = [];
  for (const rule of rules.suffixes) {
    const [suffix, replacement] = typeof rule === 'string' ? [rule, ''] : rule;
    if (!text.endsWith(suffix)) continue;
    const stem = text.slice(0, -suffix.length) + replacement;
    if (rules.canStrip !== undefined && !rules.canStrip(stem, suffix)) continue;
    for (const alternative of [stem, ...(rules.alternatives?.(stem, suffix) ?? [])]) {
      if (rules.isLongEnough(alternative)) result.push(alternative);
    }
  }
  return result;
}
