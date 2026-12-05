// Content warning: this file contains offensive language by design.
import { describe, expect, it } from 'vitest';
import { check, find } from '../../src/index';

const roots = (text: string) => find(text).map((match) => match.root);

describe('Entries that collide with everyday words', () => {
  it('matches বাঁড়া and গাঁড় only with chandrabindu', () => {
    expect(roots('বাঁড়া')).toEqual(['বাঁড়া']);
    expect(roots('গাঁড়')).toEqual(['গাঁড়']);
    for (const text of ['বাড়া', 'বাড়ানো', 'দাম বাড়ার কারণে', 'গাড়ি', 'গাড়', 'নতুন গাড়িটা']) {
      expect(check(text), text).toBe(false);
    }
  });

  it('matches chut but not cut, cuter, cutter or chuti', () => {
    expect(roots('chut')).toEqual(['chut']);
    for (const text of ['cut the cake', 'cuter', 'cutter', 'chuti', 'chutir din', 'chutney']) {
      expect(check(text), text).toBe(false);
    }
  });

  it('matches chud, chodas, lucca and lawra but not cud, codas, Luca, Laura or Leura', () => {
    expect(roots('chud chodas lucca lawra lewra')).toEqual([
      'chudi',
      'choda',
      'luiccha',
      'leora',
      'leora',
    ]);
    for (const text of ['chew the cud', 'two codas', 'Luca', 'Laura', 'Leura']) {
      expect(check(text), text).toBe(false);
    }
  });

  it('keeps the dogfooding traps clean', () => {
    for (const text of [
      'maggi',
      'chuti',
      'বাড়া',
      'বাড়ানো',
      'গাড়ি',
      'মাগুরা',
      'গুদাম',
      'পাঠশালা',
      'খাবার ভালো',
      'kuti kuti',
      'kutir shilpo',
      'নেড়ে',
    ]) {
      expect(check(text), text).toBe(false);
    }
  });

  it('leaves out the words that were left out on purpose', () => {
    for (const text of [
      'gud',
      'bara',
      'baara',
      'laura',
      'mc',
      'bc',
      'শুয়োর',
      'ছাগল',
      'হিজড়া',
      'শালী',
      'নটি',
    ]) {
      expect(check(text), text).toBe(false);
    }
  });
});

describe('v0.1.2 Lexicon additions', () => {
  it.each([
    ['বোকচোদ', 'বোকাচোদা'],
    ['বাঞ্চোদ', 'বাইনচোদ'],
    ['বোনচোদ', 'বাইনচোদ'],
    ['চোদমারানি', 'চুতমারানি'],
    ['চুত মারানি', 'চুতমারানি'],
    ['চোদানির পোলা', 'চোদানির পোলা'],
    ['গাণ্ডুমারা', 'গান্ডুমারা'],
    ['চোদবি', 'চোদা'],
    ['মাগীবাজ', 'মাগিবাজ'],
    ['রান্ডি', 'রেন্ডি'],
    ['লেউড়া', 'লেওড়া'],
    ['bkcd', 'bokachoda'],
    ['madar chod', 'madarchod'],
    ['bain chod', 'bainchod'],
    ['chut marani', 'chutmarani'],
    ['chodanir pola', 'chodanir pola'],
    ['vodai', 'bhodai'],
    ['magibaz', 'magibaj'],
    ['bezonna', 'bejonma'],
    ['bhosdike', 'bsdk'],
    ['randi', 'rendi'],
    ['wtf', 'wtf'],
    ['stfu', 'stfu'],
    ['fvck', 'fuck'],
    ['btch', 'bitch'],
  ])('%s matches %s', (text, root) => {
    expect(roots(text)).toEqual([root]);
  });
});

describe('Hinglish collisions', () => {
  it('accepts the documented collisions of lund and laude', () => {
    expect(roots('Lund')).toEqual(['lund']);
    expect(roots('summa cum laude')).toEqual(['lund']);
  });

  it('leaves out mc, bc, bare suar, kamini and kaminey', () => {
    for (const text of ['mc', 'bc', 'suar', 'Kamini', 'kaminey', 'kamini ful']) {
      expect(check(text), text).toBe(false);
    }
  });

  it('allows the English words that fold onto an Entry', () => {
    for (const text of ['cut', 'lode', 'tatty', 'randy', 'chute', 'blunder', 'china']) {
      expect(check(text), text).toBe(false);
    }
  });

  it('keeps words that banglish already holds under banglish', () => {
    expect(find('chutiya harami').map((match) => match.lang)).toEqual(['banglish', 'banglish']);
    expect(find('chutiye kamine').map((match) => [match.root, match.lang])).toEqual([
      ['chutiya', 'hinglish'],
      ['kamina', 'hinglish'],
    ]);
  });
});
