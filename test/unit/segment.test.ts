import { describe, expect, it } from 'vitest';
import { segment } from '../../src/core/segment';

/** Each Word as [normalized text, original slice, script]. */
function words(input: string): [string, string, string][] {
  return segment(input).map((word) => [word.text, input.slice(word.start, word.end), word.script]);
}

describe('segment', () => {
  it('splits a Chunk into two Words at a comma', () => {
    expect(words('hello,world')).toEqual([
      ['hello', 'hello', 'latin'],
      ['world', 'world', 'latin'],
    ]);
  });

  it('splits a Word at an emoji and keeps the offsets after it', () => {
    expect(words('f🍆ck')).toEqual([
      ['f', 'f', 'latin'],
      ['ck', 'ck', 'latin'],
    ]);
  });

  it('splits a Chunk where the script changes between Latin and Bengali', () => {
    expect(words('fuckটা')).toEqual([
      ['fuck', 'fuck', 'latin'],
      ['টা', 'টা', 'bengali'],
    ]);
  });

  it('keeps Wildcards that touch letters inside one Word', () => {
    expect(words('f**k _x_')).toEqual([
      ['f**k', 'f**k', 'latin'],
      ['_x_', '_x_', 'latin'],
    ]);
  });

  it('gives no Word for Wildcards alone', () => {
    expect(words('**** ____')).toEqual([]);
  });

  it('keeps runs of leet symbols that touch a letter or digit inside one Word', () => {
    expect(words('a$$ @ss 5h17')).toEqual([
      ['a$$', 'a$$', 'latin'],
      ['@ss', '@ss', 'latin'],
      ['ss', 'ss', 'latin'],
      ['5h17', '5h17', 'latin'],
    ]);
  });

  it('reads ! between two letters both as leet and as a split', () => {
    expect(words('fuck!you')).toEqual([
      ['fuck!you', 'fuck!you', 'latin'],
      ['fuck', 'fuck', 'latin'],
      ['you', 'you', 'latin'],
    ]);
  });

  it('gives sub-Words at ! and | with their own original offsets', () => {
    expect(words('ওরে bal!bhai x a|b')).toEqual([
      ['ওরে', 'ওরে', 'bengali'],
      ['bal!bhai', 'bal!bhai', 'latin'],
      ['bal', 'bal', 'latin'],
      ['bhai', 'bhai', 'latin'],
      ['x', 'x', 'latin'],
      ['a|b', 'a|b', 'latin'],
      ['a', 'a', 'latin'],
      ['b', 'b', 'latin'],
    ]);
  });

  it('keeps sh!t as one intact Word spanning its sub-Words', () => {
    expect(words('sh!t')).toEqual([
      ['sh!t', 'sh!t', 'latin'],
      ['sh', 'sh', 'latin'],
      ['t', 't', 'latin'],
    ]);
  });

  it('folds a Cyrillic lookalike into Latin and records the Transformation', () => {
    expect(segment('fu\u0441k')).toMatchObject([
      { text: 'fuck', start: 0, end: 4, script: 'latin', transformations: ['lookalike'] },
    ]);
  });

  it('leaves real Cyrillic untouched and routes only Words with a Latin letter', () => {
    expect(words('\u0441\u0443\u043A\u0430')).toEqual([]);
    expect(segment('\u0441\u0443\u043Aa')).toMatchObject([
      { text: '\u0441\u0443\u043Aa', start: 0, end: 4, script: 'latin', transformations: [] },
    ]);
  });

  it('splits a trailing ! off into an edge sub-Word', () => {
    expect(words('fuck!')).toEqual([
      ['fuck!', 'fuck!', 'latin'],
      ['fuck', 'fuck', 'latin'],
    ]);
  });

  it('splits a whole trailing run of ! | @ off into one edge sub-Word', () => {
    expect(words('bal!|@')).toEqual([
      ['bal!|@', 'bal!|@', 'latin'],
      ['bal', 'bal', 'latin'],
    ]);
  });

  it('splits a leading ! off into an edge sub-Word', () => {
    expect(words('!diot')).toEqual([
      ['!diot', '!diot', 'latin'],
      ['diot', 'diot', 'latin'],
    ]);
  });

  it('gives each one-sided and the two-sided edge sub-Word when both edges have a run', () => {
    expect(words('!diot!')).toEqual([
      ['!diot!', '!diot!', 'latin'],
      ['!diot', '!diot', 'latin'],
      ['diot!', 'diot!', 'latin'],
      ['diot', 'diot', 'latin'],
    ]);
  });

  it('splits the edge-trimmed core at ! between two letters', () => {
    expect(words('sh!t!')).toEqual([
      ['sh!t!', 'sh!t!', 'latin'],
      ['sh!t', 'sh!t', 'latin'],
      ['sh', 'sh', 'latin'],
      ['t', 't', 'latin'],
    ]);
  });

  it('does not split at $ on either end of a Word', () => {
    expect(words('$hit$')).toEqual([['$hit$', '$hit$', 'latin']]);
  });
});
