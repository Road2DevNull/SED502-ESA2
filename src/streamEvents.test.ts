import { describe, expect, it } from 'vitest';

import { parseCoachEvent, StreamFailure } from './streamEvents';

describe('parseCoachEvent', () =>
{
  it('accepts a grade event with strengths and tips', () =>
  {
    const event = parseCoachEvent({ type: 'grade', grade: 2, strengths: 'Schöne Farben.', tips: ['Mehr Licht.'] });

    expect(event).toEqual({ type: 'grade', grade: 2, strengths: 'Schöne Farben.', tips: ['Mehr Licht.'] });
  });

  it('rejects a grade outside the school range', () =>
  {
    expect(() => parseCoachEvent({ type: 'grade', grade: 7, strengths: '', tips: [] })).toThrow(StreamFailure);
  });

  it('throws the server message for an error event', () =>
  {
    expect(() => parseCoachEvent({ type: 'error', error: 'Die KI ist ausgefallen.' }))
      .toThrow('Die KI ist ausgefallen.');
  });
});
