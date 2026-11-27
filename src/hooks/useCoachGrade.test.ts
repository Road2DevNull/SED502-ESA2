// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCoachGrade } from './useCoachGrade';
import { readCoachStream, StreamFailure } from '../streamEvents';
import type { CoachEvent } from '../streamEvents';

vi.mock('../streamEvents', async (importOriginal) =>
({
  ...(await importOriginal<typeof import('../streamEvents')>()),
  readCoachStream: vi.fn(),
}));

const DRAWING = 'data:image/png;base64,AAAA';
const GRADE_EVENT: CoachEvent = { type: 'grade', grade: 2, strengths: 'Schöne Farben.', tips: ['Mehr Licht.'] };

/*
*****************************************************************************
*                               streamEvents                                *
* ------------------------------------------------------------------------- *
* Replaces the coach stream with the given events for one request.          *
* Returns: Nothing because the mock is configured as a side effect.         *
*****************************************************************************
*/
function mockStream(...events: CoachEvent[]): void
{
  vi.mocked(readCoachStream).mockImplementationOnce(async function* ()
  {
    for (const event of events) yield event;
  });
}

afterEach(() =>
{
  cleanup();
  vi.clearAllMocks();
});

describe('useCoachGrade', () =>
{
  it('streams the text and ends with the grade', async () =>
  {
    mockStream({ type: 'text', text: '{"grade"' }, GRADE_EVENT, { type: 'done' });

    const { result } = renderHook(() => useCoachGrade());

    await act(() => result.current.requestGrade(DRAWING));

    expect(result.current.state).toEqual({
      status: 'success',
      result: { grade: 2, strengths: 'Schöne Farben.', tips: ['Mehr Licht.'] },
      text: '{"grade"',
    });
    expect(readCoachStream).toHaveBeenCalledWith('/api/coach', { drawing: DRAWING }, expect.any(AbortSignal));
  });

  it('reports the stream failure and sends the same drawing again on retry', async () =>
  {
    vi.mocked(readCoachStream).mockImplementationOnce(async function* ()
    {
      if (Date.now() > 0) throw new StreamFailure('Der KI-Dienst ist gerade nicht erreichbar.');
      yield { type: 'done' } as CoachEvent;
    });
    mockStream(GRADE_EVENT, { type: 'done' });

    const { result } = renderHook(() => useCoachGrade());

    await act(() => result.current.requestGrade(DRAWING));

    expect(result.current.state).toEqual({ status: 'error', message: 'Der KI-Dienst ist gerade nicht erreichbar.' });

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(readCoachStream).toHaveBeenCalledTimes(2);
    expect(vi.mocked(readCoachStream).mock.calls[1][1]).toEqual({ drawing: DRAWING });
  });
});
