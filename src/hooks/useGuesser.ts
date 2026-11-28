import { useCallback, useEffect, useRef, useState } from 'react';

import { failureCode } from '../apiUtils';
import { errorMessageFor } from '../errorMessages';
import { requestStream } from '../streamEvents';
import type { Feedback, Guess } from '../types';

const GUESS_ENDPOINT = '/api/guess';
const ROUNDS_ENDPOINT = '/api/rounds';
const CHECK_INTERVAL_MS = 4000;
const MAX_HISTORY_SENT = 12;
const MAX_GUESSES_KEPT = 30;
const LEADING_ARTICLE_PATTERN = /^(ein|eine|einen|einem|der|die|das)\s+/i;
const NON_ALPHANUMERIC_PATTERN = /[^\p{L}\p{N}]/gu;

type LatestDrawing =
{
  image: string | null;
  version: number;
  checked: number;
};

type GuessHistoryEntry =
{
  guess: string;
  feedback?: Feedback;
};

/*
*****************************************************************************
*                               normalizeWord                               *
* ------------------------------------------------------------------------- *
* Normalizes a word for tolerant comparison.                                *
* Returns: The lowercase word without article and special characters so     *
* guesses can be compared reliably.                                         *
*****************************************************************************
*/
function normalizeWord(word: string): string
{
  return word
    .toLocaleLowerCase('de')
    .normalize('NFKC')
    .replace(LEADING_ARTICLE_PATTERN, '')
    .replace(NON_ALPHANUMERIC_PATTERN, '');
}

/*
*****************************************************************************
*                             buildGuessHistory                             *
* ------------------------------------------------------------------------- *
* Reduces the stored guesses to the entries that are sent to Gemini.        *
* Returns: The most recent guesses with their feedback so Gemini does not   *
* repeat itself.                                                            *
*****************************************************************************
*/
function buildGuessHistory(guesses: Guess[]): GuessHistoryEntry[]
{
  return guesses.slice(-MAX_HISTORY_SENT).map(({ guess, feedback }) => (
    feedback ? { guess, feedback } : { guess }
  ));
}

/*
*****************************************************************************
*                                useGuesser                                 *
* ------------------------------------------------------------------------- *
* Controls a complete guessing round: word, drawing, guesses and saving.    *
* Returns: State values and actions so the guess page can render and steer  *
* the round.                                                                *
*****************************************************************************
*/
export function useGuesser()
{
  const [canvasKey, setCanvasKey] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [status, setStatus] = useState<string>('Wähle ein Wort, um zu beginnen.');
  const [isBusy, setIsBusy] = useState(false);
  const [isSolved, setIsSolved] = useState(false);

  // Refs mirror the state that the polling interval and async callbacks must read synchronously.
  const roundStartedRef = useRef<string | null>(null);
  const generationRef = useRef(0);
  const latestRef = useRef<LatestDrawing>({ image: null, version: 0, checked: 0 });
  const isInFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const selectedWordRef = useRef<string | null>(null);
  const isSolvedRef = useRef(false);
  const guessesRef = useRef<Guess[]>([]);
  const historyEndRef = useRef<HTMLLIElement | null>(null);

  useEffect(() =>
  {
    historyEndRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [guesses]);

  /*
  *****************************************************************************
  *                               resetGuesser                                *
  * ------------------------------------------------------------------------- *
  * Cancels pending work and clears the guesses of the current round.         *
  * Returns: Nothing because the function resets refs and state as a side     *
  * effect.                                                                   *
  *****************************************************************************
  */
  const resetGuesser = useCallback((): void =>
  {
    generationRef.current++;
    abortRef.current?.abort();
    isInFlightRef.current = false;
    latestRef.current.checked = latestRef.current.version;
    guessesRef.current = [];
    isSolvedRef.current = false;
    setGuesses([]);
    setIsBusy(false);
    setIsSolved(false);
  }, []);

  /*
  *****************************************************************************
  *                                  choose                                   *
  * ------------------------------------------------------------------------- *
  * Locks the chosen word and starts the round.                               *
  * Returns: Nothing because the function updates refs and state as a side    *
  * effect.                                                                   *
  *****************************************************************************
  */
  const choose = (word: string): void =>
  {
    if (selectedWordRef.current) return;

    resetGuesser();
    roundStartedRef.current = new Date().toISOString();
    selectedWordRef.current = word;
    setSelectedWord(word);
    setStatus('Zeichne los! Gemini rät nach deinem ersten Strich.');

    // A drawing made before choosing the word counts as unchecked and is sent right away.
    const latest = latestRef.current;
    latest.checked = latest.version - (latest.image ? 1 : 0);
  };

  /*
  *****************************************************************************
  *                                 saveRound                                 *
  * ------------------------------------------------------------------------- *
  * Stores the current round in the backend.                                  *
  * Returns: True when the round was saved or nothing had to be saved,        *
  * otherwise false, so the caller knows whether it may continue.             *
  *****************************************************************************
  */
  const saveRound = async (): Promise<boolean> =>
  {
    const word = selectedWordRef.current;

    if (!word) return true;

    try
    {
      const response = await fetch(ROUNDS_ENDPOINT,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            {
              word,
              image: latestRef.current.image,
              guesses: guessesRef.current,
              startedAt: roundStartedRef.current,
              solved: isSolvedRef.current,
            },
          ),
        });

      if (!response.ok) throw new Error(`Save failed (HTTP ${response.status})`);

      setSaveError(null);

      return true;
    }
    catch
    {
      setSaveError('Speichern fehlgeschlagen.');

      return false;
    }
  };

  /*
  *****************************************************************************
  *                                 newRound                                  *
  * ------------------------------------------------------------------------- *
  * Saves the finished round and prepares an empty canvas for the next one.   *
  * Returns: Nothing because the function resets refs and state as a side     *
  * effect.                                                                   *
  *****************************************************************************
  */
  const newRound = async (): Promise<void> =>
  {
    if (!(await saveRound())) return;

    resetGuesser();
    setCanvasKey((key) => key + 1);
    selectedWordRef.current = null;
    setSelectedWord(null);
    setStatus('Wähle ein neues Wort.');
    setImage(null);
    latestRef.current.image = null;
    latestRef.current.version++;
  };

  /*
  *****************************************************************************
  *                            handleDrawingChange                            *
  * ------------------------------------------------------------------------- *
  * Remembers the latest canvas image and marks it as unchecked.              *
  * Returns: Nothing because the function updates refs and state as a side    *
  * effect.                                                                   *
  *****************************************************************************
  */
  const handleDrawingChange = useCallback((next: string | null): void =>
  {
    latestRef.current.image = next;
    latestRef.current.version++;
    setImage(next);

    if (!next) setStatus('Zeichnung gelöscht. Zeichne etwas Neues.');
  }, []);

  /*
  *****************************************************************************
  *                               markFeedback                                *
  * ------------------------------------------------------------------------- *
  * Stores the player's feedback for the latest guess.                        *
  * Returns: Nothing because the function updates refs and state as a side    *
  * effect.                                                                   *
  *****************************************************************************
  */
  const markFeedback = (feedback: Feedback): void =>
  {
    const current = guessesRef.current;

    if (!selectedWordRef.current || isSolvedRef.current || !current.length) return;

    const lastIndex = current.length - 1;

    if (current[lastIndex].feedback) return;

    const updated = current.map(
      (item, index) => (index === lastIndex ? { ...item, feedback } : item),
    );
    guessesRef.current = updated;
    setGuesses(updated);

    if (feedback === 'accepted')
    {
      isSolvedRef.current = true;
      setIsSolved(true);
      setStatus('🎉 Lösung manuell akzeptiert!');
      abortRef.current?.abort();

      return;
    }

    latestRef.current.version++;
    setStatus(feedback === 'close'
      ? 'Richtige Spur! Gemini sucht einen anderen Begriff …'
      : 'Nicht richtig. Gemini versucht etwas anderes …');
  };

  /*
  *****************************************************************************
  *                               checkDrawing                                *
  * ------------------------------------------------------------------------- *
  * Sends a changed drawing to Gemini and stores the new guess.               *
  * Returns: Nothing because the function updates refs and state as a side    *
  * effect.                                                                   *
  *****************************************************************************
  */
  const checkDrawing = useCallback(async (): Promise<void> =>
  {
    const current = latestRef.current;

    if (!selectedWordRef.current || isSolvedRef.current || !current.image) return;
    if (current.version === current.checked || isInFlightRef.current) return;

    const { image: imageData, version, checked: previousChecked } = current;
    const round = generationRef.current;
    const controller = new AbortController();

    abortRef.current = controller;
    isInFlightRef.current = true;
    current.checked = version;
    setIsBusy(true);
    setStatus('Gemini betrachtet deine Zeichnung …');

    let hasGuess = false;

    try
    {
      const events = requestStream(
        GUESS_ENDPOINT,
        { image: imageData, history: buildGuessHistory(guessesRef.current) },
        controller.signal,
      );

      for await (const event of events)
      {
        if (round !== generationRef.current || controller.signal.aborted) return;

        if (event.type === 'guess')
        {
          const guess = event.guess.trim();

          if (!guess)
          {
            setStatus('Noch keine Vermutung. Zeichne weiter!');

            return;
          }

          const isRepeated = guessesRef.current.some(
            (item) => normalizeWord(item.guess) === normalizeWord(guess),
          );

          if (isRepeated)
          {
            setStatus('Gemini hat einen alten Begriff wiederholt. Warte auf eine neue Zeichnungsänderung oder gib Feedback.');

            return;
          }

          const nextGuesses = [...guessesRef.current, { guess, explanation: '' }]
            .slice(-MAX_GUESSES_KEPT);

          guessesRef.current = nextGuesses;
          setGuesses(nextGuesses);
          hasGuess = true;

          if (normalizeWord(guess) === normalizeWord(selectedWordRef.current ?? ''))
          {
            isSolvedRef.current = true;
            setIsSolved(true);
            setStatus('🎉 Richtig geraten!');
          }
          else
          {
            setStatus('Gemini rät weiter, sobald du weiterzeichnest.');
          }
        }
        else if (event.type === 'text' && hasGuess)
        {
          const updated = guessesRef.current.map((item, index, all) => (
            index === all.length - 1
              ? { ...item, explanation: item.explanation + event.text }
              : item
          ));

          guessesRef.current = updated;
          setGuesses(updated);
        }
      }
    }
    catch (error)
    {
      if (round === generationRef.current && !controller.signal.aborted)
      {
        setStatus(errorMessageFor(failureCode(error)));
      }
    }
    finally
    {
      if (round === generationRef.current)
      {
        // An aborted request without a stored guess must be retried when the drawing is checked again.
        if (controller.signal.aborted && !hasGuess) current.checked = previousChecked;

        isInFlightRef.current = false;
        setIsBusy(false);
      }
    }
  }, []);

  useEffect(() =>
  {
    const timer = window.setInterval(() =>
    {
      void checkDrawing();
    }, CHECK_INTERVAL_MS);

    return () =>
    {
      window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [checkDrawing]);

  return {
    selectedWord,
    image,
    guesses,
    status,
    isBusy,
    isSolved,
    saveError,
    canvasKey,
    historyEndRef,
    choose,
    newRound,
    handleDrawingChange,
    markFeedback,
  };
}
