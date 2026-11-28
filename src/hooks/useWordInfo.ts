import { useCallback, useEffect, useState } from 'react';

import { errorMessageFor, HttpStatusError } from '../errorMessages';
import type { WordInfo } from '../types';

const WORD_INFO_ENDPOINT = '/api/word-info';
const NO_ENTRY_MESSAGE = 'Kein Eintrag zu dem gewählten Wort!';
const LOAD_ERROR_MESSAGE = 'Die Wortinfo konnte nicht geladen werden.';

export type WordInfoStatus = 'loading' | 'success' | 'error';

export type UseWordInfo =
{
  info: WordInfo | null;
  status: WordInfoStatus;
  error: string | null;
  retry: () => void;
};

type WordInfoResult =
{
  requestKey: string;
  info: WordInfo | null;
  error: string | null;
};

/*
*****************************************************************************
*                                isRecord                                   *
* ------------------------------------------------------------------------- *
* Tells whether an unknown value is a plain object.                         *
* Returns: True for plain objects so properties can be read safely.         *
*****************************************************************************
*/
function isRecord(value: unknown): value is Record<string, unknown>
{
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*
*****************************************************************************
*                               isWordInfo                                  *
* ------------------------------------------------------------------------- *
* Checks whether an unknown value has the shape of a word info response.    *
* Returns: True when the value can be shown as word information.            *
*****************************************************************************
*/
function isWordInfo(value: unknown): value is WordInfo
{
  return isRecord(value)
    && typeof value.word === 'string'
    && typeof value.type === 'string'
    && typeof value.definition === 'string'
    && (value.example === null || typeof value.example === 'string');
}

/*
*****************************************************************************
*                                useWordInfo                                *
* ------------------------------------------------------------------------- *
* Loads the word information for a word and tracks loading, success and     *
* error states. Each attempt is keyed so that stale answers are ignored.    *
* Returns: The info, the status, an error message and a retry function so   *
* the word picker can render all three states.                              *
*****************************************************************************
*/
export function useWordInfo(word: string): UseWordInfo
{
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<WordInfoResult | null>(null);
  const requestKey = `${word}:${attempt}`;

  useEffect(() =>
  {
    const controller = new AbortController();

    /*
    *****************************************************************************
    *                              loadWordInfo                                 *
    * ------------------------------------------------------------------------- *
    * Requests the word information and stores the answer for this attempt.    *
    * Returns: Nothing because the function updates state as a side effect.    *
    *****************************************************************************
    */
    async function loadWordInfo(): Promise<void>
    {
      try
      {
        const response = await fetch(`${WORD_INFO_ENDPOINT}?word=${encodeURIComponent(word)}`, {
          signal: controller.signal,
        });

        // The lookup endpoint rejects some generated suggestions before querying the dictionary.
        if (response.status === 400 || response.status === 404)
        {
          setResult({ requestKey, info: null, error: NO_ENTRY_MESSAGE });
          return;
        }

        if (!response.ok) throw new HttpStatusError(response.status);

        const data: unknown = await response.json();

        if (!isWordInfo(data)) throw new Error('Invalid word info response');

        setResult({ requestKey, info: data, error: null });
      }
      catch (error: unknown)
      {
        if (controller.signal.aborted) return;

        setResult({ requestKey, info: null, error: errorMessageFor(error, LOAD_ERROR_MESSAGE) });
      }
    }

    void loadWordInfo();

    return () => controller.abort();
  }, [word, requestKey]);

  /*
  *****************************************************************************
  *                                   retry                                   *
  * ------------------------------------------------------------------------- *
  * Starts a new request for the same word.                                   *
  * Returns: Nothing because the function changes the attempt as a side effect.*
  *****************************************************************************
  */
  const retry = useCallback((): void =>
  {
    setAttempt((current) => current + 1);
  }, []);

  const currentResult = result?.requestKey === requestKey ? result : null;

  if (currentResult === null)
  {
    return { info: null, status: 'loading', error: null, retry };
  }

  return {
    info: currentResult.info,
    status: currentResult.error === null ? 'success' : 'error',
    error: currentResult.error,
    retry,
  };
}
