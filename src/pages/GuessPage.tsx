import DrawingCanvas from '../components/DrawingCanvas';
import GuessPanel from '../components/GuessPanel';
import WordPicker from '../components/WordPicker';
import { useGuesser } from '../hooks/useGuesser';

/*
*****************************************************************************
*                                 GuessPage                                 *
* ------------------------------------------------------------------------- *
* Renders the guessing view of the current round.                           *
* Returns: The page JSX so React can render the guessing view.              *
*****************************************************************************
*/
export default function GuessPage()
{
  const {
    selectedWord,
    image,
    guesses,
    status,
    isBusy,
    error,
    historyEndRef,
    canvasKey,
    choose,
    newRound,
    handleDrawingChange,
  } = useGuesser();

  return (
    <section className="page">
      <h2>Raten</h2>
      <WordPicker onChoose={choose} onNewRound={newRound} />
      {!selectedWord && <p>Wähle ein Wort, um zu beginnen.</p>}
      {selectedWord && (
        <div className="workspace">
          <DrawingCanvas key={canvasKey} onDrawingChange={handleDrawingChange} />
          <GuessPanel
            guesses={guesses}
            status={status}
            isBusy={isBusy}
            error={error}
            hasSelectedWord
            hasDrawing={image !== null}
            historyEndRef={historyEndRef}
          />
        </div>
      )}
    </section>
  );
}
