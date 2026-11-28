import { describe, expect, it } from 'vitest';
import {
  isValidCanvasImage,
  MAX_CANVAS_IMAGE_LENGTH,
  MAX_GUESS_LENGTH,
  MAX_HISTORY_ENTRIES,
  parseHistory,
} from './validation.ts';

const SMALL_PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('isValidCanvasImage', () =>
{
  it('accepts a PNG or JPEG data URL', () =>
  {
    expect(isValidCanvasImage(SMALL_PNG)).toBe(true);
    expect(isValidCanvasImage('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
  });

  it('rejects other image types and non-strings', () =>
  {
    expect(isValidCanvasImage('data:image/gif;base64,R0lGOD')).toBe(false);
    expect(isValidCanvasImage('https://example.com/a.png')).toBe(false);
    expect(isValidCanvasImage(42)).toBe(false);
  });

  it('rejects images above the size limit', () =>
  {
    const oversized = `data:image/png;base64,${'A'.repeat(MAX_CANVAS_IMAGE_LENGTH)}`;

    expect(isValidCanvasImage(oversized)).toBe(false);
  });
});

describe('parseHistory', () =>
{
  it('returns an empty list when no history was sent', () =>
  {
    expect(parseHistory(undefined)).toEqual([]);
  });

  it('keeps valid entries with and without feedback', () =>
  {
    expect(parseHistory([
      { guess: 'Himmel' },
      { guess: 'Wolke', feedback: 'close' },
    ])).toEqual([
      { guess: 'Himmel' },
      { guess: 'Wolke', feedback: 'close' },
    ]);
  });

  it('rejects a history longer than the limit', () =>
  {
    const history = Array.from({ length: MAX_HISTORY_ENTRIES + 1 }, () => ({ guess: 'Sonne' }));

    expect(parseHistory(history)).toBeNull();
  });

  it('accepts a history exactly at the limit', () =>
  {
    const history = Array.from({ length: MAX_HISTORY_ENTRIES }, () => ({ guess: 'Sonne' }));

    expect(parseHistory(history)).toHaveLength(MAX_HISTORY_ENTRIES);
  });

  it('rejects a guess longer than the limit', () =>
  {
    expect(parseHistory([{ guess: 'a'.repeat(MAX_GUESS_LENGTH + 1) }])).toBeNull();
  });

  it('rejects unknown feedback values and non-array payloads', () =>
  {
    expect(parseHistory([{ guess: 'Himmel', feedback: 'maybe' }])).toBeNull();
    expect(parseHistory({ guess: 'Himmel' })).toBeNull();
  });
});
