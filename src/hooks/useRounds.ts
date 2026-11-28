import { useEffect, useState } from 'react';

import { ApiFailure, failureCode, isRecord, readErrorCode } from '../apiUtils';
import { errorMessageFor } from '../errorMessages';
import type { Round } from '../types';

const ROUNDS_ENDPOINT = '/api/rounds';

type RoundsResult =
{
  rounds: Round[];
  error: string | null;
};

/*
*****************************************************************************
*                                  isRound                                  *
* ------------------------------------------------------------------------- *
* Checks whether an unknown value has the shape of a stored round.          *
* Returns: True or false so the value can be narrowed to a round.           *
*****************************************************************************
*/
function isRound(value: unknown): value is Round
{
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.word === 'string'
    && typeof value.finishedAt === 'string'
    && typeof value.solved === 'boolean'
    && typeof value.hasImage === 'boolean'
    && Array.isArray(value.guesses)
    && value.guesses.every(
      (guess: unknown) => isRecord(guess) && typeof guess.guess === 'string',
    );
}

/*
*****************************************************************************
*                                parseRounds                                *
* ------------------------------------------------------------------------- *
* Validates the unknown rounds response of the backend.                     *
* Returns: The validated rounds so the history only renders trusted data.   *
*****************************************************************************
*/
function parseRounds(data: unknown): Round[]
{
  if (!Array.isArray(data) || !data.every(isRound))
  {
    throw new ApiFailure('invalid_stream');
  }

  return data;
}

/*
*****************************************************************************
*                                 useRounds                                 *
* ------------------------------------------------------------------------- *
* Loads the stored rounds and tracks the loading and error states.          *
* Returns: The rounds, the error message and the loading flag so the        *
* history page can render them.                                             *
*****************************************************************************
*/
export function useRounds()
{
  const [result, setResult] = useState<RoundsResult | null>(null);

  useEffect(() =>
  {
    const controller = new AbortController();

    fetch(ROUNDS_ENDPOINT, { signal: controller.signal })
      .catch(() =>
      {
        throw new ApiFailure('network');
      })
      .then(async (response) =>
      {
        if (!response.ok) throw new ApiFailure(await readErrorCode(response));

        const data: unknown = await response.json().catch(() => null);

        return parseRounds(data);
      })
      .then((rounds) =>
      {
        if (!controller.signal.aborted) setResult({ rounds, error: null });
      })
      .catch((reason: unknown) =>
      {
        if (controller.signal.aborted) return;

        setResult({ rounds: [], error: errorMessageFor(failureCode(reason)) });
      });

    return () => controller.abort();
  }, []);

  return {
    rounds: result?.rounds ?? [],
    error: result?.error ?? null,
    isLoading: result === null,
  };
}
