import { useCallback, useEffect, useState } from 'react';

import { errorMessageFor, HttpStatusError } from '../errorMessages';
import type { Round } from '../types';

const ROUNDS_ENDPOINT = '/api/rounds';
const LOAD_ERROR_MESSAGE = 'Der Verlauf konnte nicht geladen werden.';
const SAVE_ERROR_MESSAGE = 'Die Runde konnte nicht gespeichert werden.';

export type RoundsStatus = 'loading' | 'success' | 'error';

export type UseRounds =
{
  rounds: Round[];
  status: RoundsStatus;
  error: string | null;
  saveRound: (round: Round) => Promise<boolean>;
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
*                                  isRound                                  *
* ------------------------------------------------------------------------- *
* Checks whether an unknown value has the shape of a stored round.          *
* Returns: True when the value can be used as a round.                      *
*****************************************************************************
*/
function isRound(value: unknown): value is Round
{
  return isRecord(value)
    && typeof value.word === 'string'
    && typeof value.startedAt === 'string'
    && typeof value.solved === 'boolean'
    && Array.isArray(value.guesses)
    && value.guesses.every(
      (guess: unknown) => isRecord(guess) && typeof guess.guess === 'string',
    );
}

/*
*****************************************************************************
*                                 useRounds                                 *
* ------------------------------------------------------------------------- *
* Loads and saves rounds and tracks loading, success and error states.      *
* Returns: The rounds, the status, an error message and a save function so  *
* the history page can render them.                                         *
*****************************************************************************
*/
export function useRounds(): UseRounds
{
  const [rounds, setRounds] = useState<Round[]>([]);
  const [status, setStatus] = useState<RoundsStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() =>
  {
    const controller = new AbortController();

    fetch(ROUNDS_ENDPOINT, { signal: controller.signal })
      .then(async (response) =>
      {
        if (!response.ok) throw new HttpStatusError(response.status);

        const data: unknown = await response.json();

        if (!Array.isArray(data) || !data.every(isRound))
        {
          throw new Error('Invalid rounds response');
        }

        return data;
      })
      .then((loaded) =>
      {
        if (controller.signal.aborted) return;

        setRounds(loaded);
        setStatus('success');
      })
      .catch((error: unknown) =>
      {
        if (controller.signal.aborted) return;

        setError(errorMessageFor(error, LOAD_ERROR_MESSAGE));
        setStatus('error');
      });

    return () => controller.abort();
  }, []);

  /*
  *****************************************************************************
  *                                 saveRound                                 *
  * ------------------------------------------------------------------------- *
  * Sends a finished round to the server and appends it to the list.          *
  * Returns: A promise with true when the round was stored, otherwise false   *
  * so the caller can react to the failure.                                   *
  *****************************************************************************
  */
  const saveRound = useCallback(async (round: Round): Promise<boolean> =>
  {
    try
    {
      const response = await fetch(ROUNDS_ENDPOINT,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(round),
        });

      if (!response.ok) throw new HttpStatusError(response.status);

      setRounds((current) => [...current, round]);
      setError(null);
      return true;
    }
    catch (error: unknown)
    {
      setError(errorMessageFor(error, SAVE_ERROR_MESSAGE));
      return false;
    }
  }, []);

  return { rounds, status, error, saveRound };
}
