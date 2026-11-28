import { describe, expect, it } from 'vitest';
import { parseCoachText } from './coachText';

describe('parseCoachText', () =>
{
  it('separates the praise paragraph from the tip lines', () =>
  {
    expect(parseCoachText('Schöne Farben.\n- Mehr Kontrast\n- Pinsel wechseln')).toEqual({
      strengths: 'Schöne Farben.',
      tips: ['Mehr Kontrast', 'Pinsel wechseln'],
    });
  });

  it('joins a multi-line praise paragraph into one text', () =>
  {
    expect(parseCoachText('Erster Satz.\nZweiter Satz.').strengths).toBe('Erster Satz. Zweiter Satz.');
  });

  it('keeps a bare dash line out of the praise text', () =>
  {
    expect(parseCoachText('-\n- Tipp')).toEqual({ strengths: '', tips: ['Tipp'] });
  });

  it('ignores blank lines and empty tips', () =>
  {
    expect(parseCoachText('\n\n- \n  \n- Licht setzen\n')).toEqual({
      strengths: '',
      tips: ['Licht setzen'],
    });
  });

  it('does not treat a leading minus in a word as a tip', () =>
  {
    expect(parseCoachText('-5 Punkte wären zu wenig.')).toEqual({
      strengths: '-5 Punkte wären zu wenig.',
      tips: [],
    });
  });

  it('returns empty results for empty text', () =>
  {
    expect(parseCoachText('')).toEqual({ strengths: '', tips: [] });
  });
});
