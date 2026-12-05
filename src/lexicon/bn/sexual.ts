// Lexicon: bn/sexual
// Content warning: this file contains offensive language by design.
// Provenance: original work by contributors (see git history).
// Cross-checked against (never copied from): none
//
// Keys are Bangla-Folded (spec §5.8), so মাগি/মাগী or শালা/সালা are one key: list a Variant
// only when it folds to a different key.
import type { Entry } from '../../core/types';

export default [
  {
    root: 'চুদ',
    severity: 'severe',
    category: 'sexual',
    embedded: true,
    note: 'Embedded: catches চুদি, চুদা, চুদির, চোদাচুদি and other verb forms.',
  },
  {
    root: 'চোদা',
    variants: ['চোদ', 'চোদন', 'চোদে', 'চোদাস', 'চোদনা', 'চোদু', 'চোদসে', 'চোদবি', 'চোদব'],
    severity: 'severe',
    category: 'sexual',
    note: 'Not Embedded: চোদ্দ (fourteen) contains চোদ.',
  },
  {
    root: 'খানকি',
    severity: 'severe',
    category: 'sexual',
    embedded: true,
    note: 'Embedded: catches খানকিমাগি and খানকিরপোলা written as one word.',
  },
  { root: 'মাগি', severity: 'severe', category: 'sexual' },
  { root: 'বেশ্যা', variants: ['বেইশ্যা'], severity: 'severe', category: 'sexual' },
  { root: 'ভোদা', severity: 'severe', category: 'sexual' },
  {
    root: 'গুদ',
    severity: 'severe',
    category: 'sexual',
    note: 'Whole word only, so গুদাম (warehouse) stays clean.',
  },
  {
    root: 'চুতমারানি',
    variants: ['চুৎমারানি', 'চুত মারানি', 'চোদমারানি'],
    severity: 'severe',
    category: 'sexual',
    note: 'চুৎ folds to চুত্, so চুৎমারানি needs its own Variant.',
  },
  { root: 'গুদমারানি', severity: 'severe', category: 'sexual' },
  { root: 'লেওড়া', variants: ['ল্যাওড়া', 'লেউড়া'], severity: 'severe', category: 'sexual' },
  { root: 'রেন্ডি', variants: ['রান্ডি'], severity: 'severe', category: 'sexual' },
  {
    root: 'বাঁড়া',
    severity: 'severe',
    category: 'sexual',
    suffixes: false,
    note: 'Folding drops ঁ, so বাড়া (to grow, to serve food) collides: it is on allow.ts, and no suffixes keeps বাড়ার clean.',
  },
  { root: 'পুটকিমারা', severity: 'severe', category: 'sexual' },
  { root: 'হোগামারানি', severity: 'severe', category: 'sexual' },
  {
    // Bangla-script English: a word belongs to the Language whose rules catch it (ADR-0002).
    root: 'ফাক',
    variants: ['ফাকিং'],
    severity: 'severe',
    category: 'sexual',
    suffixes: false,
    note: 'Folding drops ঁ, so ফাঁক (gap) collides: it is on allow.ts, and no suffixes keeps ফাঁকের clean.',
  },
] satisfies Entry[];
