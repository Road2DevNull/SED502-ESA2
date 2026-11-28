import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiFailure, failureCode } from '../apiUtils';
import { errorMessageFor } from '../errorMessages';
import { requestStream } from '../streamEvents';
import type { CoachState } from '../types';

const COACH_ENDPOINT = '/api/coach';

/*
*****************************************************************************
*                               useCoachGrade                               *
* ------------------------------------------------------------------------- *
* Manages the request state of the academy coach grading.                   *
* Returns: The current state and a function that starts the grading so the  *
* academy page can render and trigger it.                                   *
*****************************************************************************
*/
export function useCoachGrade()
{
  const [state, setState] = useState<CoachState>({ status: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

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
  const requestGrade = useCallback(async (image: string): Promise<void> =>
  {
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: 'loading' });

    let grade: number | null = null;
    let text = '';

    try
    {
      const events = requestStream(COACH_ENDPOINT, { image }, controller.signal);

      for await (const event of events)
      {
        if (event.type === 'grade')
        {
          grade = event.grade;
          setState({ status: 'streaming', grade, text });
        }
        else if (event.type === 'text')
        {
          if (grade === null) throw new ApiFailure('invalid_stream');

          text += event.text;
          setState({ status: 'streaming', grade, text });
        }
      }

      if (controller.signal.aborted) return;
      if (grade === null) throw new ApiFailure('stream_incomplete');

      setState({ status: 'success', grade, text });
    }
    catch (error)
    {
      if (controller.signal.aborted) return;

      setState({ status: 'error', message: errorMessageFor(failureCode(error)) });
    }
  }, []);

  return { state, requestGrade };
}
