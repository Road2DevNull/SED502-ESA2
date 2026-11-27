import { describe, expect, it } from 'vitest';

import { cleanTips, gradeLabel } from './coachText';

describe('coachText', () =>
{
  it('maps the school grades to their German words', () =>
  {
    expect(gradeLabel(1)).toBe('sehr gut');
    expect(gradeLabel(6)).toBe('ungenügend');
  });

  it('removes empty tips and trims the others', () =>
  {
    expect(cleanTips(['  Mehr Licht.  ', '   ', ''])).toEqual(['Mehr Licht.']);
  });
});
