import { useCallback, useEffect, useRef, useState } from 'react';

const WORD_COUNT = 5;
const API_URL =
  `https://random-word-api.herokuapp.com/word?number=${WORD_COUNT}&lang=de&diff=1`;
const FALLBACK_SETS = [
  ['Regenschirm', 'Giraffe', 'Rakete', 'Schneemann', 'Fahrrad'],
  ['Leuchtturm', 'Kaktus', 'Pinguin', 'Schlüssel', 'Drachen'],
  ['Roboter', 'Pizza', 'Vulkan', 'Schmetterling', 'Schloss'],
  ['Elefant', 'Flugzeug', 'Eisberg', 'Krone', 'Kamera'],
];

/*
*****************************************************************************
*                                parseWords                                 *
* ------------------------------------------------------------------------- *
* Validates the response of the word API and trims every word.              *
* Returns: The five cleaned words so the picker can offer them.             *
*****************************************************************************
*/
function parseWords(data: unknown): string[]
{
  if (!Array.isArray(data) || data.length !== WORD_COUNT)
  {
    throw new Error('Invalid word list');
  }

  const words = data.map((item: unknown) =>
  {
    if (typeof item !== 'string' || !item.trim()) throw new Error('Invalid word list');

    return item.trim();
  });
  const uniqueWords = new Set(words.map((word) => word.toLocaleLowerCase('de')));

  if (uniqueWords.size !== WORD_COUNT) throw new Error('Duplicate words');

  return words;
}

/*
*****************************************************************************
*                                fetchWords                                 *
* ------------------------------------------------------------------------- *
* Loads five random German words from the public word API.                  *
* Returns: A promise with the validated words so the picker can display     *
* them.                                                                     *
*****************************************************************************
*/
async function fetchWords(signal: AbortSignal): Promise<string[]>
{
  const response = await fetch(API_URL, { signal });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return parseWords(await response.json());
}

/*
*****************************************************************************
*                               useWordPicker                               *
* ------------------------------------------------------------------------- *
* Loads word suggestions and falls back to local words when the API fails.  *
* Returns: The words, the loading flag, the error message and a reload      *
* function so the picker can render and refresh them.                       *
*****************************************************************************
*/
export function useWordPicker()
{
  const [words, setWords] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const fallbackIndexRef = useRef<number | null>(null);

  // State is only updated in promise callbacks; `reload` bumps `attempt` to trigger a new fetch.
  useEffect(() =>
  {
    const controller = new AbortController();

    fetchWords(controller.signal)
      .then((list) =>
      {
        if (controller.signal.aborted) return;

        setWords(list);
        setError(null);
      })
      .catch((reason: unknown) =>
      {
        if (controller.signal.aborted) return;

        if (fallbackIndexRef.current === null)
        {
          fallbackIndexRef.current = Math.floor(Math.random() * FALLBACK_SETS.length);
        }

        setWords(FALLBACK_SETS[fallbackIndexRef.current++ % FALLBACK_SETS.length]);
        setError('Wort-API nicht erreichbar: Ersatzwörter geladen.');
        console.warn('Word API:', reason);
      })
      .finally(() =>
      {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [attempt]);

  /*
  *****************************************************************************
  *                                  reload                                   *
  * ------------------------------------------------------------------------- *
  * Starts a new word request.                                                *
  * Returns: Nothing because the function only updates state to trigger the   *
  * request.                                                                  *
  *****************************************************************************
  */
  const reload = useCallback((): void =>
  {
    setIsLoading(true);
    setError(null);
    setAttempt((current) => current + 1);
  }, []);

  return { words, isLoading, error, reload };
}
