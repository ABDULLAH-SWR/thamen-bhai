/** Finds Embedded keys inside a Candidate in one pass (spec §5.9, ADR-0004). */
export interface Automaton<T> {
  /**
   * The value of the first key found in `text`: the hit that ends first, and the longest key
   * among hits that end at the same place. Time is linear in `text`.
   */
  search(text: string): T | undefined;
}

/** Builds an Aho-Corasick automaton over UTF-16 units. A repeated key keeps its first value. */
export function createAutomaton<T>(entries: Iterable<readonly [string, T]>): Automaton<T> {
  const next: Map<number, number>[] = [new Map()];
  const own: (T | undefined)[] = [undefined];
  for (const [key, value] of entries) {
    let node = 0;
    for (let i = 0; i < key.length; i++) {
      const unit = key.charCodeAt(i);
      let child = (next[node] as Map<number, number>).get(unit);
      if (child === undefined) {
        child = next.length;
        next.push(new Map());
        own.push(undefined);
        (next[node] as Map<number, number>).set(unit, child);
      }
      node = child;
    }
    if (own[node] === undefined) own[node] = value;
  }
  const root = next[0] as Map<number, number>;
  // Without keys there is nothing to find, and every search is O(1).
  if (root.size === 0 && own[0] === undefined) return { search: () => undefined };

  // Failure links and outputs, breadth first. A node's output is its own key, which is the
  // longest key ending there, or else the output of its failure node.
  const fail = new Int32Array(next.length);
  const output: (T | undefined)[] = [...own];
  const queue: number[] = [...root.values()];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head] as number;
    for (const [unit, child] of next[node] as Map<number, number>) {
      let link = fail[node] as number;
      while (link !== 0 && !(next[link] as Map<number, number>).has(unit)) {
        link = fail[link] as number;
      }
      const target = (next[link] as Map<number, number>).get(unit);
      fail[child] = target !== undefined && target !== child ? target : 0;
      if (output[child] === undefined) output[child] = output[fail[child] as number];
      queue.push(child);
    }
  }

  // Units that start a key, one bit each. At the root, any other unit stays at the root,
  // and most units of most Candidates are such units. An empty key is found at the root
  // itself, so then every unit is checked.
  const starts = new Uint8Array(0x10000 / 8).fill(own[0] === undefined ? 0 : 0xff);
  for (const unit of root.keys()) {
    starts[unit >> 3] = (starts[unit >> 3] as number) | (1 << (unit & 7));
  }

  return {
    search(text: string): T | undefined {
      let node = 0;
      for (let i = 0; i < text.length; i++) {
        const unit = text.charCodeAt(i);
        if (node === 0 && ((starts[unit >> 3] as number) & (1 << (unit & 7))) === 0) continue;
        let child = (next[node] as Map<number, number>).get(unit);
        while (child === undefined && node !== 0) {
          node = fail[node] as number;
          child = (next[node] as Map<number, number>).get(unit);
        }
        node = child ?? 0;
        const found = output[node];
        if (found !== undefined) return found;
      }
      return undefined;
    },
  };
}
