import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import { errorMessageFor, HttpStatusError } from '../errorMessages';
import type { Feedback, Guess, GuessStatus } from '../types';

const GUESS_ENDPOINT = '/api/guess';
const MAX_GUESSES_KEPT = 30;
const GUESS_ERROR_MESSAGE = 'Gemini konnte die Zeichnung gerade nicht raten. Zeichne weiter, um es erneut zu versuchen.';
const LEADING_ARTICLE_PATTERN = /^(ein|eine|einen|einem|der|die|das)\s+/;
const NON_ALPHANUMERIC_PATTERN = /[^\p{L}\p{N}]/gu;

export type UseGuesser =
{
  selectedWord: string | null;
  image: string | null;
  guesses: Guess[];
  status: GuessStatus;
  isBusy: boolean;
  error: string | null;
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
*                               normalizeWord                               *
* ------------------------------------------------------------------------- *
* Normalizes a word for a tolerant comparison.                              *
* Returns: The lowercase word without leading article and special          *
* characters.                                                               *
*****************************************************************************
*/
function normalizeWord(word: string): string
{
  return word
    .normalize('NFKC')
    .toLocaleLowerCase('de')
    .trim()
    .replace(LEADING_ARTICLE_PATTERN, '')
    .replace(NON_ALPHANUMERIC_PATTERN, '');
}

/*
*****************************************************************************
*                              readGuessText                                *
* ------------------------------------------------------------------------- *
* Reads the guess from the response body of POST /api/guess.                *
* Returns: The trimmed guess, or an empty string for an unexpected body.    *
*****************************************************************************
*/
function readGuessText(data: unknown): string
{
  if (typeof data !== 'object' || data === null || !('guess' in data)) return '';

  return typeof data.guess === 'string' ? data.guess.trim() : '';
}

/*
*****************************************************************************
*                                useGuesser                                 *
* ------------------------------------------------------------------------- *
* Controls a guessing round: word, drawing, Gemini guesses and feedback.    *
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
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canvasKey, setCanvasKey] = useState(0);
  const historyEndRef = useRef<HTMLLIElement | null>(null);

  // Refs mirror state that the async request loop has to read synchronously.
  const wordRef = useRef<string | null>(null);
  const imageRef = useRef<string | null>(null);
  const lastSentRef = useRef<string | null>(null);
  const isSolvedRef = useRef(false);
  const isInFlightRef = useRef(false);
  const generationRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() =>
  {
    historyEndRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [guesses]);

  useEffect(() => () => abortRef.current?.abort(), []);

  /*
  *****************************************************************************
  *                               cancelRequest                               *
  * ------------------------------------------------------------------------- *
  * Aborts the running request so that its answer is never stored.            *
  * Returns: Nothing because the function aborts the request as a side effect.*
  *****************************************************************************
  */
  const cancelRequest = useCallback((): void =>
  {
    generationRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    isInFlightRef.current = false;
    setIsBusy(false);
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
    const word = wordRef.current;

    if (!word || !text) return;

    setGuesses((current) => [...current, { guess: text, explanation }].slice(-MAX_GUESSES_KEPT));

    if (normalizeWord(text) === normalizeWord(word))
    {
      isSolvedRef.current = true;
      setStatus('solved');
    }
  }, []);

  /*
  *****************************************************************************
  *                              requestGuesses                               *
  * ------------------------------------------------------------------------- *
  * Sends the latest unsent drawing to POST /api/guess, one request at a      *
  * time. A drawing that changed meanwhile is sent after the answer arrived.  *
  * Returns: Nothing because the function updates refs and state as a side    *
  * effect.                                                                   *
  *****************************************************************************
  */
  const requestGuesses = useCallback(async (): Promise<void> =>
  {
    if (isInFlightRef.current) return;

    const generation = generationRef.current;

    isInFlightRef.current = true;
    setIsBusy(true);

    try
    {
      while (!isSolvedRef.current && wordRef.current && imageRef.current && imageRef.current !== lastSentRef.current)
      {
        const drawing = imageRef.current;
        const controller = new AbortController();

        abortRef.current = controller;
        lastSentRef.current = drawing;
        setError(null);

        try
        {
          const response = await fetch(GUESS_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ drawing }),
            signal: controller.signal,
          });

          if (!response.ok) throw new HttpStatusError(response.status);

          const guess = readGuessText(await response.json());

          if (!guess) throw new Error('Invalid guess response');
          if (generation !== generationRef.current) return;

          addGuess(guess);
        }
        catch (caught: unknown)
        {
          if (generation !== generationRef.current) return;

          // A failed drawing may be sent again after the next stroke.
          lastSentRef.current = null;
          setError(errorMessageFor(caught, GUESS_ERROR_MESSAGE));

          return;
        }
      }
    }
    finally
    {
      if (generation === generationRef.current)
      {
        isInFlightRef.current = false;
        abortRef.current = null;
        setIsBusy(false);
      }
    }
  }, [addGuess]);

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
    if (wordRef.current) return;

    wordRef.current = word;
    setSelectedWord(word);
    setStatus('drawing');

    // A drawing made before the word was chosen is sent right away.
    void requestGuesses();
  }, [requestGuesses]);

  /*
  *****************************************************************************
  *                                 newRound                                  *
  * ------------------------------------------------------------------------- *
  * Resets word, drawing, guesses and running requests for the next round.    *
  * Returns: Nothing because the function resets state as a side effect.      *
  *****************************************************************************
  */
  const newRound = useCallback((): void =>
  {
    cancelRequest();
    wordRef.current = null;
    imageRef.current = null;
    lastSentRef.current = null;
    isSolvedRef.current = false;
    setSelectedWord(null);
    setImage(null);
    setGuesses([]);
    setError(null);
    setStatus('idle');
    setCanvasKey((key) => key + 1);
  }, [cancelRequest]);

  /*
  *****************************************************************************
  *                            handleDrawingChange                            *
  * ------------------------------------------------------------------------- *
  * Remembers the latest canvas image and asks Gemini about it.               *
  * Returns: Nothing because the function updates state as a side effect.     *
  *****************************************************************************
  */
  const handleDrawingChange = useCallback((next: string | null): void =>
  {
    imageRef.current = next;
    setImage(next);

    if (next === null)
    {
      // A cleared canvas must not receive an answer for the old drawing.
      cancelRequest();
      lastSentRef.current = null;

      return;
    }

    void requestGuesses();
  }, [cancelRequest, requestGuesses]);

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

    if (feedback === 'accepted')
    {
      isSolvedRef.current = true;
      cancelRequest();
      setStatus('solved');
    }
  }, [cancelRequest]);

  return {
    selectedWord,
    image,
    guesses,
    status,
    isBusy,
    error,
    canvasKey,
    historyEndRef,
    choose,
    newRound,
    handleDrawingChange,
    addGuess,
    markFeedback,
  };
}
