import { describe, expect, it } from 'vitest';

import { createTtlCache, isValidWord, parseWordInfo } from './wordInfoRoute.ts';

const HAUS_EXTRACT = [
  '== Haus (Deutsch) ==',
  '',
  '=== Substantiv, n ===',
  '',
  'Aussprache:',
  'Bedeutungen:',
  '[1] zu einem bestimmten Zweck erbautes Gebäude',
  '[2] zum Wohnen dienendes Gebäude',
  'Beispiele:',
  '[1] „Das Haus steht am Waldrand.“',
  '==== Übersetzungen ====',
  '',
  '== Haus (Niederländisch) ==',
  '=== Substantiv, n ===',
  'Bedeutungen:',
  '[1] Niederländische Bedeutung',
].join('\n');

describe('isValidWord', () =>
{
  it('accepts German letters including umlauts and ß', () =>
  {
    expect(isValidWord('Haus')).toBe(true);
    expect(isValidWord('Schlüssel')).toBe(true);
    expect(isValidWord('Fuß')).toBe(true);
  });

  it('rejects empty, spaced, numeric and overlong words', () =>
  {
    expect(isValidWord('')).toBe(false);
    expect(isValidWord('Haus 1')).toBe(false);
    expect(isValidWord('Haus1')).toBe(false);
    expect(isValidWord('a'.repeat(41))).toBe(false);
  });
});

describe('parseWordInfo', () =>
{
  it('maps the German section to type, definition and example', () =>
  {
    expect(parseWordInfo('Haus', HAUS_EXTRACT)).toEqual({
      word: 'Haus',
      type: 'Substantiv',
      definition: 'zu einem bestimmten Zweck erbautes Gebäude',
      example: 'Das Haus steht am Waldrand.',
    });
  });

  it('returns null when the word has no German section', () =>
  {
    expect(parseWordInfo('Haus', '== Haus (Englisch) ==\n=== Noun ===\nBedeutungen:\n[1] house')).toBeNull();
  });

  it('returns a null example when the entry has no examples', () =>
  {
    const extract = '== Haus (Deutsch) ==\n=== Substantiv, n ===\nBedeutungen:\n[1] Gebäude\n==== Übersetzungen ====';

    expect(parseWordInfo('Haus', extract)?.example).toBeNull();
  });
});

describe('createTtlCache', () =>
{
  it('returns a value until its time to live has passed', () =>
  {
    let currentTime = 0;
    const cache = createTtlCache<string>(1000, 10, () => currentTime);

    cache.set('Haus', 'cached');
    currentTime = 999;
    expect(cache.get('Haus')).toBe('cached');

    currentTime = 1000;
    expect(cache.get('Haus')).toBeUndefined();
  });

  it('evicts the oldest entry when the size limit is reached', () =>
  {
    const cache = createTtlCache<string>(60_000, 2);

    cache.set('Haus', 'a');
    cache.set('Baum', 'b');
    cache.set('Auto', 'c');

    expect(cache.get('Haus')).toBeUndefined();
    expect(cache.get('Baum')).toBe('b');
    expect(cache.get('Auto')).toBe('c');
  });
});
