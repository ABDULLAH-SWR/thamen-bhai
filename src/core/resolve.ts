import { SEVERITY_RANK as importedSeverityRank } from './index-build';
import type { LangId, Match } from './types';

/**
 * Module-local copies of imported bindings used once per comparison. Vitest runs the source
 * through Vite's SSR transform, which reads an imported binding through a getter on every
 * use; copies keep tests as fast as the bundled package.
 */
const SEVERITY_RANK = importedSeverityRank;

const LANG_RANK: Readonly<Record<LangId, number>> = { en: 0, banglish: 1, hinglish: 2, bn: 3 };

/**
 * Overlap resolution (spec §5.11.3): rank candidate Matches, keep each one that does not
 * overlap a Match already kept, and return the kept Matches sorted by `start`.
 *
 * Overlap is checked against a bitmap of covered input positions, so the cost is the total
 * length of the candidate Matches, not their count squared (ADR-0004).
 */
export function resolveOverlaps(matches: readonly Match[], inputLength: number): Match[] {
  const ranked = [...matches].sort(
    (a, b) =>
      b.end - b.start - (a.end - a.start) ||
      SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
      transformationCount(a) - transformationCount(b) ||
      LANG_RANK[a.lang] - LANG_RANK[b.lang] ||
      a.start - b.start,
  );
  const covered = new Uint8Array(inputLength);
  const kept: Match[] = [];
  for (const match of ranked) {
    if (isCovered(covered, match.start, match.end)) continue;
    covered.fill(1, match.start, match.end);
    kept.push(match);
  }
  return kept.sort((a, b) => a.start - b.start);
}

function isCovered(covered: Uint8Array, start: number, end: number): boolean {
  for (let i = start; i < end; i++) if (covered[i] === 1) return true;
  return false;
}

/** Transformations of the Candidate behind a Match; `find` always records them. */
function transformationCount(match: Match): number {
  return match.explain?.transformations.length ?? 0;
}
