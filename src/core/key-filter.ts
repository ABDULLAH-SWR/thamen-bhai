/**
 * A cheap pre-check for a set of keys: one bit per hash of a key's first two UTF-16 units.
 * Most Candidates miss every index, and looking one up hashes the whole string; checking
 * two units first skips that for nearly all misses. A clear bit means the key is certainly
 * not in the set; a set bit means it may be.
 */
export type KeyFilter = Uint8Array;

/** 4 KiB per filter: a few percent of misses get through with a few thousand keys. */
const BITS = 1 << 15;

/** The bit for a key of at least two units. */
function slot(key: string): number {
  return ((key.charCodeAt(0) << 5) ^ key.charCodeAt(1)) & (BITS - 1);
}

/** The filter of an empty set, shared: most Allowlists, and Lexicons still to be written. */
let emptyFilter: KeyFilter | undefined;

/** A filter over `keys`. Keys shorter than two units set the last byte, which `slot` never uses. */
export function createKeyFilter(keys: Iterable<string>): KeyFilter {
  let filter: KeyFilter | undefined;
  for (const key of keys) {
    filter ??= new Uint8Array(BITS / 8 + 1);
    if (key.length < 2) {
      filter[BITS / 8] = 1;
      continue;
    }
    const bit = slot(key);
    filter[bit >> 3] = (filter[bit >> 3] as number) | (1 << (bit & 7));
  }
  if (filter !== undefined) return filter;
  emptyFilter ??= new Uint8Array(BITS / 8 + 1);
  return emptyFilter;
}

/** Whether `key` may be one of the filter's keys. */
export function mayContain(filter: KeyFilter, key: string): boolean {
  if (key.length < 2) return filter[BITS / 8] === 1;
  const bit = slot(key);
  return ((filter[bit >> 3] as number) & (1 << (bit & 7))) !== 0;
}
