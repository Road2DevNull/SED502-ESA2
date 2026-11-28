import { cleanTips, gradeLabel } from '../coachText';
import type { CoachState } from '../types';
import './CoachPanel.css';

export interface CoachPanelProps
{
  state: CoachState;
  hasDrawing: boolean;
  onRequest: () => void;
  onRetry: () => void;
}

/*
*****************************************************************************
*                              describeStatus                               *
* ------------------------------------------------------------------------- *
* Picks the status text that tells the player what the coach is doing.      *
* Returns: A German status message for the current grading state.          *
*****************************************************************************
*/
function describeStatus(state: CoachState): string
{
  switch (state.status)
  {
    case 'loading':
      return 'Der Mallehrer schaut sich dein Bild an …';
    case 'streaming':
      return 'Die Bewertung entsteht gerade …';
    case 'success':
      return 'Hier ist deine Bewertung.';
    case 'error':
      return 'Die Bewertung konnte nicht abgeschlossen werden.';
    default:
      return 'Male etwas und lass es bewerten.';
  }
}

/*
*****************************************************************************
*                                CoachPanel                                 *
* ------------------------------------------------------------------------- *
* Shows the grade, strengths and tips of the coach and streams its text.    *
* Returns: The panel JSX so the academy page can show the coach feedback.   *
*****************************************************************************
*/
export default function CoachPanel({ state, hasDrawing, onRequest, onRetry }: CoachPanelProps)
{
  const isBusy = state.status === 'loading' || state.status === 'streaming';

  return (
    <aside className="panel guess-panel coach-panel" aria-label="Akademie-Bewertung">
      <h3>Akademie-Bewertung</h3>
      <p role="status">{describeStatus(state)}</p>
      {state.status === 'streaming' && <pre className="coach-stream">{state.text}</pre>}
      {state.status === 'error' && (
        <>
          <p role="alert">{state.message}</p>
          <button type="button" className="primary-button" onClick={onRetry}>
            Wiederholen
          </button>
        </>
      )}
      {state.status === 'success' && (
        <>
          <p className="coach-grade">
            <strong>{state.result.grade}</strong> – {gradeLabel(state.result.grade)}
          </p>
          <h4>Das gefällt mir</h4>
          <p>{state.result.strengths}</p>
          <h4>Tipps für dich</h4>
          <ul className="coach-tips">
            {cleanTips(state.result.tips).map((tip, index) => (
              <li key={`${index}-${tip}`}>{tip}</li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="primary-button" onClick={onRequest} disabled={!hasDrawing || isBusy}>
        Bewerten lassen
      </button>
      {!hasDrawing && <p>Zeichne zuerst etwas.</p>}
    </aside>
  );
}
