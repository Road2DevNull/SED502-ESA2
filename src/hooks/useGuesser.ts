import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import type { Feedback, Guess, GuessStatus } from '../types';

const MAX_GUESSES_KEPT = 30;

export type UseGuesser =
{
  selectedWord: string | null;
  image: string | null;
  guesses: Guess[];
  status: GuessStatus;
  canvasKey: number;
  historyEndRef: RefObject<HTMLLIElement | null>;
  choose: (word: string) => void;
  newRound: () => void;
  handleDrawingChange: (next: string | null) => void;
  addGuess: (guess: string, explanation?: string) => void;
  markFeedback: (feedback: Feedback) => void;
};

/*
*****************************************************************************
*                                useGuesser                                 *
* ------------------------------------------------------------------------- *
* Controls a guessing round: word, drawing, guesses and feedback.           *
* Returns: Typed state values and handlers so the guess page can render     *
* and steer the round.                                                      *
*****************************************************************************
*/
export function useGuesser(): UseGuesser
{
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [status, setStatus] = useState<GuessStatus>('idle');
  const [canvasKey, setCanvasKey] = useState(0);
  const historyEndRef = useRef<HTMLLIElement | null>(null);

  useEffect(() =>
  {
    historyEndRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [guesses]);

  /*
  *****************************************************************************
  *                                  choose                                   *
  * ------------------------------------------------------------------------- *
  * Locks the chosen word and starts the round.                               *
  * Returns: Nothing because the function updates state as a side effect.     *
  *****************************************************************************
  */
  const choose = useCallback((word: string): void =>
  {
    if (selectedWord) return;

    setSelectedWord(word);
    setStatus('drawing');
  }, [selectedWord]);

  /*
  *****************************************************************************
  *                                 newRound                                  *
  * ------------------------------------------------------------------------- *
  * Resets word, drawing and guesses for the next round.                      *
  * Returns: Nothing because the function resets state as a side effect.      *
  *****************************************************************************
  */
  const newRound = useCallback((): void =>
  {
    setSelectedWord(null);
    setImage(null);
    setGuesses([]);
    setStatus('idle');
    setCanvasKey((key) => key + 1);
  }, []);

  /*
  *****************************************************************************
  *                            handleDrawingChange                            *
  * ------------------------------------------------------------------------- *
  * Remembers the latest canvas image.                                        *
  * Returns: Nothing because the function updates state as a side effect.     *
  *****************************************************************************
  */
  const handleDrawingChange = useCallback((next: string | null): void =>
  {
    setImage(next);
  }, []);

  /*
  *****************************************************************************
  *                                 addGuess                                  *
  * ------------------------------------------------------------------------- *
  * Appends a guess and marks the round as solved when it matches the word.   *
  * Returns: Nothing because the function updates state as a side effect.     *
  *****************************************************************************
  */
  const addGuess = useCallback((guess: string, explanation = ''): void =>
  {
    const text = guess.trim();

    if (!selectedWord || !text) return;

    setGuesses((current) => [...current, { guess: text, explanation }].slice(-MAX_GUESSES_KEPT));

    if (text.toLocaleLowerCase('de') === selectedWord.toLocaleLowerCase('de')) setStatus('solved');
  }, [selectedWord]);

  /*
  *****************************************************************************
  *                               markFeedback                                *
  * ------------------------------------------------------------------------- *
  * Stores the feedback of the player for the latest guess.                   *
  * Returns: Nothing because the function updates state as a side effect.     *
  *****************************************************************************
  */
  const markFeedback = useCallback((feedback: Feedback): void =>
  {
    setGuesses((current) =>
    {
      const lastIndex = current.length - 1;

      if (lastIndex < 0 || current[lastIndex].feedback) return current;

      return current.map((item, index) => (index === lastIndex ? { ...item, feedback } : item));
    });

    if (feedback === 'accepted') setStatus('solved');
  }, []);

  return {
    selectedWord,
    image,
    guesses,
    status,
    canvasKey,
    historyEndRef,
    choose,
    newRound,
    handleDrawingChange,
    addGuess,
    markFeedback,
  };
}
