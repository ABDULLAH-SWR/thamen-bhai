// Random text for property and linear-time tests (spec §7): all three scripts, evasions,
// emoji and invisible characters, mixed with test Lexicon spellings so Matches happen.
// Content warning: this file contains offensive language by design.
import fc from 'fast-check';
import type { Entry } from '../../src/core/types';
import { testBanglishEntries, testBnEntries, testEnEntries } from './test-lexicon';

const spellings = (entries: readonly Entry[]) =>
  entries.flatMap((entry) => [entry.root, ...(entry.variants ?? [])]);

/** Lexicon spellings plus phrase pieces and common evasions of them. */
const WORDS = [
  ...spellings(testEnEntries),
  ...spellings(testBanglishEntries),
  ...spellings(testBnEntries),
  'son of a bitch',
  'khankir pola',
  'তোর মায়েরে',
  'f*ck',
  'f**k',
  'sh!t',
  'sh1t',
  '5h17',
  'b.a.l.e.r',
  'b a l e r',
  'fuuuuck',
  'fuck!you',
  'fuckface',
  'scunthorpe',
  'মাগির',
  'মা গি',
  'magigular',
  'global',
  'hello',
  'ami',
  'tumi',
];

/** Single characters, grouped so each kind of input shows up often. */
const CHARACTERS = [
  'abcdefghijklmnopqrstuvwxyz',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  '0123456789',
  '@$!|*#_', // leet symbols and Wildcards
  '.,-\'"?:;()/\\[]{}~^`+=<>%&', // punctuation and symbols
  ' \t\n\r\u00a0\u3000', // whitespace
  'অআইঈউঊএওকখগঘচছজঝটঠডঢণতথদধনপফবভমযরলশষসহড়ঢ়য়ৎংঃঁ', // Bengali letters
  '\u09be\u09bf\u09c0\u09c1\u09c2\u09c7\u09c8\u09cb\u09cc\u09cd\u09bc', // vowel signs, hasanta, nukta
  '\u200b\u200c\u200d\u2060\ufeff\u00ad\u034f\u202a\u202e\u2066\u2069\ufe0f\ufe00', // invisible
  'асеорухкмтнвѕіјԁоαεικνρτυχβη', // Cyrillic and Greek lookalikes, real Cyrillic
  'ｆｕｃｋＡＢ１ﬁﬂ', // fullwidth and ligatures
  '\u0301\u0300\u0308\u0327', // combining accents
];

const character = fc
  .constantFrom(...CHARACTERS)
  .chain((group) => fc.constantFrom(...Array.from(group)));

/** Emoji, including surrogate pairs, ZWJ sequences, skin tones and keycaps. */
const emoji = fc.constantFrom('🍆', '😀', '👨‍👩‍👧', '👍🏽', '🏳️‍🌈', '1️⃣', '❤️', '🇧🇩');

/** A lone surrogate: invalid UTF-16 that strings can still hold. */
const loneSurrogate = fc.constantFrom('\ud83d', '\udc4d');

const word = fc.constantFrom(...WORDS);

const token = fc.oneof(
  { weight: 6, arbitrary: character },
  { weight: 3, arbitrary: word.map((spelling) => ` ${spelling} `) },
  { weight: 1, arbitrary: word },
  { weight: 1, arbitrary: emoji },
  { weight: 1, arbitrary: fc.constantFrom(' ', ' ', '.', '-', ', ') },
  { weight: 1, arbitrary: loneSurrogate },
);

/** Random text of up to `maxTokens` tokens. */
export const randomText = (maxTokens = 40): fc.Arbitrary<string> =>
  fc.array(token, { maxLength: maxTokens, size: 'max' }).map((tokens) => tokens.join(''));
