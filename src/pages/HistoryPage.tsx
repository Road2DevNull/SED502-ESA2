import { useRounds } from '../hooks/useRounds';

/*
*****************************************************************************
*                               HistoryPage                                 *
* ------------------------------------------------------------------------- *
* Renders the stored rounds with loading, success and error states.         *
* Returns: The page JSX so React can render the history view.               *
*****************************************************************************
*/
export default function HistoryPage()
{
  const { rounds, status, error } = useRounds();

  return (
    <section className="page">
      <h2>Verlauf</h2>
      {status === 'loading' && <p role="status">Verlauf wird geladen …</p>}
      {status === 'error' && <p role="alert">{error}</p>}
      {status === 'success' && rounds.length === 0 && (
        <p>Noch keine Runden gespielt.</p>
      )}
      {status === 'success' && rounds.length > 0 && (
        <ul className="history-list">
          {rounds.map((round) => (
            <li key={`${round.startedAt}-${round.word}`}>
              {round.word}
              {' · '}
              {round.solved ? 'gelöst' : 'nicht gelöst'}
              {' · '}
              {round.guesses.length} Tipps
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
