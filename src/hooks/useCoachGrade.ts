import { useCallback, useEffect, useRef, useState } from 'react';

import { COACH_FALLBACK_MESSAGE, INCOMPLETE_STREAM_MESSAGE, readCoachStream, StreamFailure } from '../streamEvents';
import type { CoachResult, CoachState } from '../types';

const COACH_ENDPOINT = '/api/coach';

export type UseCoachGrade =
{
  state: CoachState;
  requestGrade: (drawing: string) => Promise<void>;
  retry: () => void;
};

/*
*****************************************************************************
*                                messageFor                                 *
* ------------------------------------------------------------------------- *
* Picks the message that is shown to the player for a failed grading.       *
* Returns: The German message of a stream failure, or the fallback.         *
*****************************************************************************
*/
function messageFor(error: unknown): string
{
  return error instanceof StreamFailure ? error.message : COACH_FALLBACK_MESSAGE;
}

/*
*****************************************************************************
*                               useCoachGrade                               *
* ------------------------------------------------------------------------- *
* Manages the request state of the academy coach grading.                   *
* Returns: The current state, a function that starts the grading and a      *
* retry that sends the last drawing again.                                  *
*****************************************************************************
*/
export function useCoachGrade(): UseCoachGrade
{
  const [state, setState] = useState<CoachState>({ status: 'idle' });
  const abortRef = useRef<AbortController | null>(null);
  const drawingRef = useRef<string | null>(null);

  useEffect(() =>
  {
    return () => abortRef.current?.abort();
  }, []);

  /*
  *****************************************************************************
  *                               requestGrade                                *
  * ------------------------------------------------------------------------- *
  * Sends the drawing to the coach endpoint and replaces any older request.   *
  * Returns: Nothing because the result is written to the hook state as a     *
  * side effect.                                                              *
  *****************************************************************************
  */
  const requestGrade = useCallback(async (drawing: string): Promise<void> =>
  {
    abortRef.current?.abort();

    const controller = new AbortController();

    abortRef.current = controller;
    drawingRef.current = drawing;
    setState({ status: 'loading' });

    let text = '';
    let result: CoachResult | null = null;

    try
    {
      for await (const event of readCoachStream(COACH_ENDPOINT, { drawing }, controller.signal))
      {
        if (event.type === 'text')
        {
          text += event.text;
          setState({ status: 'streaming', text });
        }
        else if (event.type === 'grade')
        {
          result = { grade: event.grade, strengths: event.strengths, tips: event.tips };
        }
      }

      if (controller.signal.aborted) return;
      if (!result) throw new StreamFailure(INCOMPLETE_STREAM_MESSAGE);

      setState({ status: 'success', result, text });
    }
    catch (error: unknown)
    {
      if (controller.signal.aborted) return;

      setState({ status: 'error', message: messageFor(error) });
    }
  }, []);

  /*
  *****************************************************************************
  *                                   retry                                   *
  * ------------------------------------------------------------------------- *
  * Sends the last drawing to the coach endpoint again.                       *
  * Returns: Nothing because the request updates the hook state.              *
  *****************************************************************************
  */
  const retry = useCallback((): void =>
  {
    const drawing = drawingRef.current;

    if (drawing) void requestGrade(drawing);
  }, [requestGrade]);

  return { state, requestGrade, retry };
}
