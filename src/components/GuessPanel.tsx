import type { RefObject } from 'react';

import type { Guess, GuessStatus } from '../types';

export interface GuessPanelProps
{
  guesses: Guess[];
  status: GuessStatus;
  isBusy: boolean;
  error: string | null;
  hasSelectedWord: boolean;
  hasDrawing: boolean;
  historyEndRef: RefObject<HTMLLIElement | null>;
}

/*
*****************************************************************************
*                              describeStatus                               *
* ------------------------------------------------------------------------- *
* Picks the status text that tells the player what Gemini is doing.         *
* Returns: A German status message for the current state of the round.      *
*****************************************************************************
*/
function describeStatus(
  { status, isBusy, hasSelectedWord, hasDrawing }: Pick<GuessPanelProps, 'status' | 'isBusy' | 'hasSelectedWord' | 'hasDrawing'>,
): string
{
  if (status === 'solved') return 'Gemini hat dein Wort erraten!';
  if (!hasSelectedWord) return 'Wähle ein Wort, um zu beginnen.';
  if (isBusy) return 'Gemini betrachtet deine Zeichnung …';
  if (!hasDrawing) return 'Zeichne deinen ersten Strich, dann rät Gemini.';

  return 'Gemini rät weiter, wenn du weiterzeichnest.';
}

/*
*****************************************************************************
*                                GuessPanel                                 *
* ------------------------------------------------------------------------- *
* Shows the status and all guesses of Gemini for the current drawing.       *
* Returns: The panel JSX so the guess page can show the live guessing.      *
*****************************************************************************
*/
export default function GuessPanel(
  { guesses, status, isBusy, error, hasSelectedWord, hasDrawing, historyEndRef }: GuessPanelProps,
)
{
  const lastIndex = guesses.length - 1;
  const isEmpty = guesses.length === 0;

  return (
    <aside className="panel guess-panel" aria-label="Gemini rät">
      <h3>Gemini rät</h3>
      <p role="status">{describeStatus({ status, isBusy, hasSelectedWord, hasDrawing })}</p>
      {error && <p role="alert">{error}</p>}
      {isEmpty && !isBusy && (
        <p className="guess-empty">Noch keine Vermutung. Zeichne einen Strich, um Gemini raten zu lassen.</p>
      )}
      {!isEmpty && (
        <ol className="guess-history" aria-label="Vermutungen von Gemini">
          {guesses.map((item, index) => (
            <li
              key={`${item.guess}-${index}`}
              ref={index === lastIndex ? historyEndRef : null}
            >
              {item.guess}
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
