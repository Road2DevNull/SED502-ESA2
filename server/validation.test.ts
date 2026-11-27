import { describe, expect, it } from 'vitest';

import { parseCoachGrade, validateGuessBody } from './validation.ts';

const PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';
const OVERSIZED_DATA_URL = `data:image/png;base64,${'A'.repeat(2_800_000)}`;

describe('validateGuessBody', () =>
{
  it('accepts a PNG data URL and returns its MIME type and data', () =>
  {
    expect(validateGuessBody({ drawing: PNG_DATA_URL })).toEqual({
      isValid: true,
      mimeType: 'image/png',
      data: 'iVBORw0KGgo=',
    });
  });

  it('rejects a body without a drawing string', () =>
  {
    expect(validateGuessBody({})).toMatchObject({ isValid: false });
    expect(validateGuessBody(null)).toMatchObject({ isValid: false });
  });

  it('rejects image types that are not PNG, JPEG or WebP', () =>
  {
    expect(validateGuessBody({ drawing: 'data:image/gif;base64,R0lGOA==' })).toMatchObject({ isValid: false });
  });

  it('rejects text that is not a base64 data URL', () =>
  {
    expect(validateGuessBody({ drawing: 'data:image/png;base64,' })).toMatchObject({ isValid: false });
    expect(validateGuessBody({ drawing: 'https://example.com/image.png' })).toMatchObject({ isValid: false });
  });

  it('rejects drawings whose decoded size exceeds the limit', () =>
  {
    expect(validateGuessBody({ drawing: OVERSIZED_DATA_URL })).toMatchObject({
      isValid: false,
      error: 'Die Zeichnung ist zu groß (maximal 2 MB).',
    });
  });
});

describe('parseCoachGrade', () =>
{
  it('accepts a grade from 1 to 6 with strengths and tips', () =>
  {
    expect(parseCoachGrade('{"grade":2,"strengths":"Gute Linien.","tips":["Mehr Kontrast"]}')).toEqual({
      grade: 2,
      strengths: 'Gute Linien.',
      tips: ['Mehr Kontrast'],
    });
  });

  it('rejects grades outside 1 to 6 and non-integer grades', () =>
  {
    expect(parseCoachGrade('{"grade":0,"strengths":"x","tips":[]}')).toBeNull();
    expect(parseCoachGrade('{"grade":7,"strengths":"x","tips":[]}')).toBeNull();
    expect(parseCoachGrade('{"grade":2.5,"strengths":"x","tips":[]}')).toBeNull();
  });

  it('rejects text that is not JSON or lacks the tips array', () =>
  {
    expect(parseCoachGrade('Note: 2')).toBeNull();
    expect(parseCoachGrade('{"grade":2,"strengths":"x"}')).toBeNull();
    expect(parseCoachGrade('{"grade":2,"strengths":"x","tips":[""]}')).toBeNull();
  });
});
