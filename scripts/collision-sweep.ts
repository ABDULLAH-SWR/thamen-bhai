// Collision sweep (dev only): runs every word of an English wordlist through the default
// Filter and reports the words that a folded Latin Language (banglish, hinglish) matches.
// English Entries are expected to match English words, so en Matches are not reported.
// Run with `npm run sweep`. Each reported word is either a real collision, which goes on the
// Language's allow.ts, or an accepted one, which is listed in ACCEPTED with its reason.
// Content warning: the report quotes offensive language by design.
import { describe, expect, it } from 'vitest';
// The word-list package (MIT) exports only the file's path, through node:path; its words are
// read as raw text here, so the sweep needs no Node types.
import wordList from '../node_modules/word-list/words.txt?raw';
import { createFilter } from '../src/index';

/** The runtime console; the project has no DOM or Node types. */
const { log } = (globalThis as unknown as { console: { log(message: string): void } }).console;

/**
 * Reviewed collisions that keep matching, with the reason. Most are the Entry itself (or
 * its spelling) appearing in the wordlist as a loanword; the rest are rare English words.
 */
const ACCEPTED: Readonly<Record<string, string>> = {
  // The Entry itself, listed in the English wordlist as a loanword or variant spelling.
  bal: 'the Entry itself',
  baal: 'a spelling of bal',
  chut: 'the Entry itself',
  gu: 'the Entry itself',
  magi: 'the Entry itself; Magi (the wise men) is accepted, see its note',
  haramzada: 'the Entry itself',
  haramzadi: 'a Variant of haramzada',
  kuta: 'a spelling of kutta',
  // Rare English words whose Banglish reading is far more common in Bangladeshi text.
  baler: 'bal + -er; the farm machine is rare in Bangladeshi text',
  balker: 'bal + -ke + -r; rare English verb',
  chuddar: 'reads as chodar (choda + -r); the shawl is spelled chador',
  chudder: 'reads as chuder (chudi); the shawl is spelled chador',
  chuddy: 'reads as chudi; Australian slang',
  cuddy: 'reads as chudi; rare English word for a small cabin',
  coot: 'folds to the key of chut; the bird is rare in Bangladeshi text',
  randier: 'rendi + -er; rare form of randy',
  tokay: 'folds to tokai; the wine and gecko are rare in Bangladeshi text',
  // Embedded khanki inside English skank words, which are insults themselves.
  skanky: 'Embedded khanki; an English insult',
  skankier: 'Embedded khanki; an English insult',
  skankiest: 'Embedded khanki; an English insult',
  skankiness: 'Embedded khanki; an English insult',
  skankinesses: 'Embedded khanki; an English insult',
  skanking: 'Embedded khanki; the dance is rare in Bangladeshi text',
  skankings: 'Embedded khanki; the dance is rare in Bangladeshi text',
};

describe('collision sweep', () => {
  it('finds no unreviewed English word that banglish or hinglish matches', () => {
    const words = wordList.split('\n').filter(Boolean);
    const filter = createFilter();
    const hits = new Map<string, string>();
    for (const word of words) {
      for (const match of filter.find(word)) {
        if (match.lang === 'en') continue;
        hits.set(word, `${match.lang}:${match.root}`);
      }
    }
    const unreviewed = [...hits].filter(([word]) => ACCEPTED[word] === undefined);
    log(
      `collision sweep: ${words.length} words, ${hits.size} hits, ${unreviewed.length} unreviewed`,
    );
    for (const [word, hit] of unreviewed) log(`  ${word} → ${hit}`);
    expect(unreviewed.map(([word, hit]) => `${word} → ${hit}`)).toEqual([]);
    // An accepted word that no longer matches is stale and must leave the list.
    expect(Object.keys(ACCEPTED).filter((word) => !hits.has(word))).toEqual([]);
  });
});
