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

/** Receives each stem and how many suffixes were stripped; returns `true` to stop. */
export type StemVisitor = (stem: string, suffixes: number) => boolean;

/** Visits the stems of a Candidate, as `createStemmer` describes. */
export type Stemmer = (text: string, visit: StemVisitor) => boolean;

/** One suffix rule: strip `suffix`, then put `replacement` back on the stem. */
interface Rule {
  readonly suffix: string;
  readonly replacement: string;
}

/**
 * Compiles suffix rules into a Stemmer. The Stemmer visits the stems of `text`, fewest
 * stripped suffixes first, until `visit` returns `true`, and returns whether it did. Each
 * level tries every listed suffix once, so the number of stems per Candidate is bounded
 * (ADR-0004). Rules are grouped by the last unit of their suffix, in listed order, so a
 * Candidate tries only the suffixes it can end with; nothing is allocated unless one does.
 */
export function createStemmer(rules: SuffixRules): Stemmer {
  // ASCII last units index an array; others, such as Bengali, a Map.
  const byAsciiUnit: (Rule[] | undefined)[] = new Array(0x80).fill(undefined);
  const byOtherUnit = new Map<number, Rule[]>();
  for (const rule of rules.suffixes) {
    const [suffix, replacement] = typeof rule === 'string' ? [rule, ''] : rule;
    const last = suffix.charCodeAt(suffix.length - 1);
    const group = last < 0x80 ? byAsciiUnit[last] : byOtherUnit.get(last);
    if (group !== undefined) group.push({ suffix, replacement });
    else if (last < 0x80) byAsciiUnit[last] = [{ suffix, replacement }];
    else byOtherUnit.set(last, [{ suffix, replacement }]);
  }

  /** Visits the stems of `text` with one more suffix stripped, longest suffix first. */
  const stripOne = (
    text: string,
    suffixes: number,
    visit: StemVisitor,
    next: string[] | undefined,
  ): boolean => {
    const last = text.charCodeAt(text.length - 1);
    const group = last < 0x80 ? byAsciiUnit[last] : byOtherUnit.get(last);
    if (group === undefined) return false;
    for (const { suffix, replacement } of group) {
      if (!text.endsWith(suffix)) continue;
      const stem = text.slice(0, text.length - suffix.length) + replacement;
      if (rules.canStrip !== undefined && !rules.canStrip(stem, suffix)) continue;
      if (rules.isLongEnough(stem)) {
        if (visit(stem, suffixes)) return true;
        next?.push(stem);
      }
      if (rules.alternatives === undefined) continue;
      for (const alternative of rules.alternatives(stem, suffix)) {
        if (!rules.isLongEnough(alternative)) continue;
        if (visit(alternative, suffixes)) return true;
        next?.push(alternative);
      }
    }
    return false;
  };

  return (text, visit) => {
    let level: string[] | undefined;
    for (let suffixes = 1; suffixes <= MAX_STACKED_SUFFIXES; suffixes++) {
      // The last level's stems are never stripped further, so they are not kept.
      const next: string[] | undefined = suffixes < MAX_STACKED_SUFFIXES ? [] : undefined;
      if (level === undefined) {
        if (stripOne(text, suffixes, visit, next)) return true;
      } else {
        for (const stem of level) if (stripOne(stem, suffixes, visit, next)) return true;
      }
      if (next === undefined || next.length === 0) return false;
      level = next;
    }
    return false;
  };
}
