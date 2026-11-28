import type { RefObject } from 'react';

import type { Feedback, Guess } from '../types';

const FEEDBACK_LABELS: Record<Feedback, string> =
{
  close: 'Richtige Spur, anderes Wort',
  wrong: 'Falsch',
  accepted: 'Gelöst!',
};
const FEEDBACK_SYMBOLS: Record<Feedback, string> =
{
  close: '↗',
  wrong: '✕',
  accepted: '✓',
};
const FEEDBACK_BUTTONS: Feedback[] = ['accepted', 'close', 'wrong'];
const BUTTON_LABELS: Record<Feedback, string> =
{
  close: 'Richtige Spur',
  wrong: 'Falsch',
  accepted: 'Gelöst!',
};

type GuessPanelProps =
{
  guesses: Guess[];
  status: string;
  isBusy: boolean;
  isSolved: boolean;
  hasSelectedWord: boolean;
  historyEndRef: RefObject<HTMLLIElement | null>;
  onFeedback: (feedback: Feedback) => void;
};

/*
*****************************************************************************
*                                GuessPanel                                 *
* ------------------------------------------------------------------------- *
* Renders the guesses of Gemini, the feedback buttons and the round status. *
* Returns: The panel JSX so the guess page can show the live guessing.      *
*****************************************************************************
*/
export default function GuessPanel(
  {
    guesses,
    status,
    isBusy,
    isSolved,
    hasSelectedWord,
    historyEndRef,
    onFeedback,
  }: GuessPanelProps,
)
{
  const lastIndex = guesses.length - 1;

  let tag = 'BEREIT';
  if (isSolved) tag = 'TREFFER!';
  else if (isBusy) tag = 'ANALYSIERT …';

  return (
    <aside className="guess-panel" aria-labelledby="guess-panel-title">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">DEIN KI-GEGENSPIELER</span>
          <h2 id="guess-panel-title">
            Gemini rät <span className="heading-star" aria-hidden="true">✦</span>
          </h2>
        </div>
        <span className="soon-tag">{tag}</span>
      </div>

      <div className="guess-empty guess-live">
        <div className="orb" aria-hidden="true">✧</div>
        {isSolved && <h3>Erwischt!</h3>}{!isSolved && guesses.length === 0 && <h3>Ich bin bereit!</h3>}
        <p role="status">{status}</p>

        {guesses.length > 0 && (
          <ol className="guess-history">
            {guesses.map((item, index) => (
              <li
                key={`${index}-${item.guess}`}
                ref={index === lastIndex ? historyEndRef : undefined}
              >
                <strong>{item.guess}</strong>
                {!item.feedback && item.explanation && <small>{item.explanation}</small>}
                {item.feedback && (
                  <small className="guess-feedback-label">
                    <span aria-hidden="true">{FEEDBACK_SYMBOLS[item.feedback]}</span>{' '}
                    {FEEDBACK_LABELS[item.feedback]}
                  </small>
                )}
                {index === lastIndex && !isSolved && !item.feedback && (
                  <div className="guess-actions">
                    {FEEDBACK_BUTTONS.map((feedback) => (
                      <button
                        type="button"
                        className="guess-feedback-button"
                        key={feedback}
                        onClick={() => onFeedback(feedback)}
                      >
                        <span aria-hidden="true">{FEEDBACK_SYMBOLS[feedback]}</span>{' '}
                        {BUTTON_LABELS[feedback]}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}

        {!hasSelectedWord && (
          <div className="coming-soon">✧ Wähle oben ein Zeichenwort</div>
        )}
      </div>

      <div className="guess-footer">
        <span className={isBusy ? 'phase-dot' : 'offline-dot'} aria-hidden="true" />{' '}
        {hasSelectedWord
          ? 'Bildanalyse alle 4 Sekunden bei Änderungen'
          : 'Warte auf Wortauswahl'}
      </div>
    </aside>
  );
}
