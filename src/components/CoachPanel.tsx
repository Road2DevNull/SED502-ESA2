import { parseCoachText } from '../coachText';
import type { CoachState } from '../types';
import BobRossFigure from './BobRossFigure';
import './CoachPanel.css';

type CoachPanelProps =
{
  hasDrawing: boolean;
  state: CoachState;
  onRequest: () => void;
};

type CoachResult =
{
  grade: number;
  text: string;
};

/*
*****************************************************************************
*                                getResult                                  *
* ------------------------------------------------------------------------- *
* Extracts the grade and the coach text from a streaming or finished state. *
* Returns: The result, or null while no grade has arrived yet.              *
*****************************************************************************
*/
function getResult(state: CoachState): CoachResult | null
{
  if (state.status !== 'streaming' && state.status !== 'success') return null;

  return { grade: state.grade, text: state.text };
}

/*
*****************************************************************************
*                               getBubbleText                               *
* ------------------------------------------------------------------------- *
* Selects the speech bubble text for the current coach state.               *
* Returns: The German text so the teacher can comment on the situation.     *
*****************************************************************************
*/
function getBubbleText(state: CoachState): string
{
  switch (state.status)
  {
    case 'error':
      return state.message;
    case 'success':
    case 'streaming':
      return 'Na, schau mal! Da ist etwas Schönes entstanden. Hier ist deine Bewertung.';
    case 'loading':
      return 'Lass uns mal schauen, was du da Schönes gemalt hast ...';
    default:
      return 'Hallo, mein kleiner Freund! Zeichne einfach drauflos. Wir machen hier keine Fehler, nur glückliche Unfälle.';
  }
}

/*
*****************************************************************************
*                               getStatusTag                                *
* ------------------------------------------------------------------------- *
* Selects the label of the status tag for the current coach state.          *
* Returns: The German label so the panel heading shows the progress.        *
*****************************************************************************
*/
function getStatusTag(state: CoachState): string
{
  switch (state.status)
  {
    case 'loading':
    case 'streaming':
      return 'BEWERTET …';
    case 'success':
      return 'FERTIG';
    default:
      return 'BEREIT';
  }
}

/*
*****************************************************************************
*                                CoachPanel                                 *
* ------------------------------------------------------------------------- *
* Renders the teacher, the speech bubble and the grading result.            *
* Returns: The panel JSX so the academy page can show the coach feedback.   *
*****************************************************************************
*/
export default function CoachPanel(
  {
    hasDrawing,
    state,
    onRequest,
  }: CoachPanelProps,
)
{
  const isBusy = state.status === 'loading' || state.status === 'streaming';
  const isError = state.status === 'error';
  const result = getResult(state);
  const feedback = result ? parseCoachText(result.text) : null;

  return (
    <aside className="guess-panel coach-panel" aria-labelledby="coach-panel-title">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">DEIN MALLEHRER</span>
          <h2 id="coach-panel-title">
            Akademie-Bewertung <span className="heading-star" aria-hidden="true">✦</span>
          </h2>
        </div>
        <span className="soon-tag">{getStatusTag(state)}</span>
      </div>

      <div className="coach-body">
        <div className="coach-stage">
          <BobRossFigure isBusy={isBusy} />
          <div
            className={`speech-bubble${isError ? ' coach-error' : ''}`}
            role={isError ? 'alert' : 'status'}
          >
            <p>{getBubbleText(state)}</p>
          </div>
        </div>

        {result && feedback && (
          <>
            <div className="coach-grade">
              <strong>{result.grade}</strong>
              <span>Note (1 = sehr gut, 6 = ungenügend)</span>
            </div>
            {feedback.strengths && (
              <>
                <h3>Das gefällt mir</h3>
                <p>{feedback.strengths}</p>
              </>
            )}
            {feedback.tips.length > 0 && (
              <>
                <h3>Tipps für dich</h3>
                <ul className="coach-tips">
                  {feedback.tips.map((tip, index) => (
                    <li key={`${index}-${tip}`}>{tip}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>

      <div className="guess-footer">
        <button
          type="button"
          className="primary-button"
          onClick={onRequest}
          disabled={!hasDrawing || isBusy}
        >
          <span aria-hidden="true">🎓</span> Bewerten lassen
        </button>
        {!hasDrawing && <span>Zeichne zuerst etwas</span>}
      </div>
    </aside>
  );
}
