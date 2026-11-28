import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../canvasSize';
import type { Feedback, Round } from '../types';

const FEEDBACK_LABELS: Record<Feedback, string> =
{
  close: '↗ Richtige Spur',
  wrong: '✕ Falsch',
  accepted: '✓ Akzeptiert',
};

type HistoryCardProps =
{
  round: Round;
};

/*
*****************************************************************************
*                                HistoryCard                                *
* ------------------------------------------------------------------------- *
* Renders one finished round with its drawing and guesses.                  *
* Returns: The article JSX so the history page can list the round.          *
*****************************************************************************
*/
export default function HistoryCard({ round }: HistoryCardProps)
{
  return (
    <article className="history-card">
      <div className="history-card-head">
        <h2>{round.word}</h2>
        <span>{round.solved ? '✓ Gelöst' : 'Nicht gelöst'}</span>
      </div>
      <small>{new Date(round.finishedAt).toLocaleString('de-AT')}</small>

      {round.hasImage ? (
        <img
          className="history-picture"
          src={`/api/rounds/${round.id}/image`}
          alt={`Zeichnung zum Wort ${round.word}`}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          loading="lazy"
        />
      ) : (
        <div className="history-picture history-no-image">Keine Zeichnung gespeichert</div>
      )}

      <h3>{`Geminis Vermutungen (${round.guesses.length})`}</h3>
      {round.guesses.length > 0 ? (
        <ol className="history-guesses">
          {round.guesses.map((guess, index) => (
            <li key={`${index}-${guess.guess}`}>
              <strong>{guess.guess}</strong>
              {guess.feedback && <span>{FEEDBACK_LABELS[guess.feedback]}</span>}
              {guess.feedback !== 'wrong' && guess.feedback !== 'close' && guess.explanation && (
                <small>{guess.explanation}</small>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>Gemini hat noch nichts geraten.</p>
      )}
    </article>
  );
}
