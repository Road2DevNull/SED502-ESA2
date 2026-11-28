import DrawingCanvas from '../components/DrawingCanvas';
import GuessPanel from '../components/GuessPanel';
import WordPicker from '../components/WordPicker';
import { usePageMeta } from '../hooks/usePageMeta';
import { useGuesser } from '../hooks/useGuesser';

/*
*****************************************************************************
*                                 GuessPage                                 *
* ------------------------------------------------------------------------- *
* Renders the guessing game with word picker, canvas and guess panel.       *
* Returns: The page JSX so the router can show the start route.             *
*****************************************************************************
*/
export default function GuessPage()
{
  const {
    selectedWord,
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
  } = useGuesser();

  usePageMeta('Zeichnen | pAIn-t', 'Zeichne ein Wort und lass Gemini raten, was du gemalt hast.');

  return (
    <div className="guess-page">
      <h1 className="guess-title">Deine Kunst. <span>Geminis Vermutung.</span></h1>

      {saveError && (
        <p role="alert" className="save-error">
          {saveError} Die Runde wurde nicht zurückgesetzt.
        </p>
      )}

      <WordPicker selectedWord={selectedWord} onChoose={choose} onNewRound={newRound} />

      <div className="workspace">
        <DrawingCanvas key={canvasKey} onDrawingChange={handleDrawingChange} />
        <GuessPanel
          guesses={guesses}
          status={status}
          isBusy={isBusy}
          isSolved={isSolved}
          hasSelectedWord={selectedWord !== null}
          historyEndRef={historyEndRef}
          onFeedback={markFeedback}
        />
      </div>
    </div>
  );
}
