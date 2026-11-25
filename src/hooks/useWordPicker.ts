import { useCallback, useState } from 'react';

export const WORD_COUNT = 5;

const WORD_POOL = [
  'Regenschirm', 'Giraffe', 'Rakete', 'Schneemann', 'Fahrrad', 'Leuchtturm',
  'Kaktus', 'Pinguin', 'Schlüssel', 'Drachen', 'Roboter', 'Pizza', 'Vulkan',
  'Schmetterling', 'Schloss', 'Elefant', 'Flugzeug', 'Eisberg', 'Krone', 'Kamera',
];

export type UseWordPicker =
{
  words: string[];
  lockedWord: string | null;
  reroll: () => void;
  lock: (word: string) => void;
  unlock: () => void;
};

/*
*****************************************************************************
*                               pickRandomWords                             *
* ------------------------------------------------------------------------- *
* Chooses distinct random words from the pool with a Fisher-Yates shuffle.  *
* Returns: Exactly WORD_COUNT distinct words so the picker can offer them.  *
*****************************************************************************
*/
export function pickRandomWords(): string[]
{
  const pool = [...WORD_POOL];

  for (let index = pool.length - 1; index > 0; index--)
  {
    const swapIndex = Math.floor(Math.random() * (index + 1));

    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }

  return pool.slice(0, WORD_COUNT);
}

/*
*****************************************************************************
*                               useWordPicker                               *
* ------------------------------------------------------------------------- *
* Offers five words, re-rolls them and locks the chosen word.               *
* Returns: The words, the locked word and the actions so the picker         *
* component can render and control the selection.                           *
*****************************************************************************
*/
export function useWordPicker(): UseWordPicker
{
  const [words, setWords] = useState<string[]>(pickRandomWords);
  const [lockedWord, setLockedWord] = useState<string | null>(null);

  /*
  *****************************************************************************
  *                                  reroll                                   *
  * ------------------------------------------------------------------------- *
  * Replaces the offered words unless a word is locked.                       *
  * Returns: Nothing because the function updates state as a side effect.    *
  *****************************************************************************
  */
  const reroll = useCallback((): void =>
  {
    if (lockedWord) return;

    setWords(pickRandomWords());
  }, [lockedWord]);

  /*
  *****************************************************************************
  *                                   lock                                    *
  * ------------------------------------------------------------------------- *
  * Locks one of the offered words.                                           *
  * Returns: Nothing because the function updates state as a side effect.    *
  *****************************************************************************
  */
  const lock = useCallback((word: string): void =>
  {
    if (lockedWord || !words.includes(word)) return;

    setLockedWord(word);
  }, [lockedWord, words]);

  /*
  *****************************************************************************
  *                                  unlock                                   *
  * ------------------------------------------------------------------------- *
  * Releases the locked word and offers new words.                            *
  * Returns: Nothing because the function updates state as a side effect.    *
  *****************************************************************************
  */
  const unlock = useCallback((): void =>
  {
    setLockedWord(null);
    setWords(pickRandomWords());
  }, []);

  return { words, lockedWord, reroll, lock, unlock };
}
