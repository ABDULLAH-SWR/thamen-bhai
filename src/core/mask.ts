import { clusters } from './cluster';
import type { CleanOptions, Match } from './types';

/**
 * A Separator Cluster, kept by `clean()`: whitespace, or punctuation other than the leet
 * symbols `@ !` and the Wildcards `* # _` (spec §5.12). `|` and `$` are symbols, not
 * punctuation, so they are masked too.
 */
const SEPARATOR = /^(?:\s|(?![@!*#_])\p{P})$/u;

/** Masks every Match in the original text, Cluster by Cluster (spec §5.12). */
export function maskMatches(
  text: string,
  matches: readonly Match[],
  options: CleanOptions = {},
): string {
  const mask = options.mask ?? '*';
  let result = '';
  let from = 0;
  for (const match of matches) {
    result += text.slice(from, match.start);
    from = match.end;
    // A replacer replaces the whole span; mask and keepFirst are then ignored.
    if (options.replacer !== undefined) {
      result += options.replacer(match);
      continue;
    }
    // keepFirst keeps a whole Cluster, so a Bengali vowel sign keeps its consonant.
    let keepNext = options.keepFirst === true;
    for (const cluster of clusters(text.slice(match.start, match.end))) {
      if (SEPARATOR.test(cluster)) {
        result += cluster;
      } else if (keepNext) {
        result += cluster;
        keepNext = false;
      } else {
        result += mask;
      }
    }
  }
  return result + text.slice(from);
}
