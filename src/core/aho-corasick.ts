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
  const next: Map<string, number>[] = [new Map()];
  const own: (T | undefined)[] = [undefined];
  for (const [key, value] of entries) {
    let node = 0;
    for (const unit of key.split('')) {
      let child = (next[node] as Map<string, number>).get(unit);
      if (child === undefined) {
        child = next.length;
        next.push(new Map());
        own.push(undefined);
        (next[node] as Map<string, number>).set(unit, child);
      }
      node = child;
    }
    if (own[node] === undefined) own[node] = value;
  }

  // Failure links and outputs, breadth first. A node's output is its own key, which is the
  // longest key ending there, or else the output of its failure node.
  const fail = new Int32Array(next.length);
  const output: (T | undefined)[] = [...own];
  const queue: number[] = [...(next[0] as Map<string, number>).values()];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head] as number;
    for (const [unit, child] of next[node] as Map<string, number>) {
      let link = fail[node] as number;
      while (link !== 0 && !(next[link] as Map<string, number>).has(unit)) {
        link = fail[link] as number;
      }
      const target = (next[link] as Map<string, number>).get(unit);
      fail[child] = target !== undefined && target !== child ? target : 0;
      if (output[child] === undefined) output[child] = output[fail[child] as number];
      queue.push(child);
    }
  }

  return {
    search(text: string): T | undefined {
      let node = 0;
      for (let i = 0; i < text.length; i++) {
        const unit = text[i] as string;
        while (node !== 0 && !(next[node] as Map<string, number>).has(unit)) {
          node = fail[node] as number;
        }
        node = (next[node] as Map<string, number>).get(unit) ?? 0;
        const found = output[node];
        if (found !== undefined) return found;
      }
      return undefined;
    },
  };
}
