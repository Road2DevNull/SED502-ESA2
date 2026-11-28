import HistoryCard from '../components/HistoryCard';
import { usePageMeta } from '../hooks/usePageMeta';
import { useRounds } from '../hooks/useRounds';

/*
*****************************************************************************
*                                HistoryPage                                *
* ------------------------------------------------------------------------- *
* Renders all finished rounds with loading and error states.                *
* Returns: The page JSX so the router can show the history route.           *
*****************************************************************************
*/
export default function HistoryPage()
{
  const { rounds, error, isLoading } = useRounds();
  const visibleRounds = rounds.filter((round) => round.guesses.length > 0);

  usePageMeta('Verlauf | pAIn-t', 'Alle abgeschlossenen Runden mit Zeichnung und Gemini-Vermutungen.');

  return (
    <section className="history-page">
      <span className="eyebrow">DEIN ZEICHENARCHIV</span>
      <h1>Dein <span>Verlauf.</span></h1>
      <p>Abgeschlossene Runden mit Zeichnung und allen Gemini-Vermutungen. Die Daten bleiben lokal auf deinem Backend.</p>

      {isLoading && <p role="status">Lade Verlauf …</p>}
      {error && <p role="alert">{error}</p>}
      {!isLoading && !error && visibleRounds.length === 0 && (
        <p>Noch keine abgeschlossenen Runden. Zeichne etwas und klicke auf „Neue Runde“.</p>
      )}

      <div className="history-grid">
        {visibleRounds.map((round) => <HistoryCard key={round.id} round={round} />)}
      </div>
    </section>
  );
}
