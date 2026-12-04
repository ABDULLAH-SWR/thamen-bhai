import type { Match } from './types';

/**
 * Overlap resolution (spec §5.11.3): rank candidate Matches, keep each one that does not
 * overlap a Match already kept, and return the kept Matches sorted by `start`.
 *
 * Overlap is checked against a bitmap of covered input positions, so the cost is the total
 * length of the candidate Matches, not their count squared (ADR-0004).
 */
export function resolveOverlaps(matches: readonly Match[], inputLength: number): Match[] {
  const ranked = [...matches].sort(
    (a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start,
  );
  const covered = new Uint8Array(inputLength);
  const kept: Match[] = [];
  for (const match of ranked) {
    if (covered.subarray(match.start, match.end).includes(1)) continue;
    covered.fill(1, match.start, match.end);
    kept.push(match);
  }
  return kept.sort((a, b) => a.start - b.start);
}
