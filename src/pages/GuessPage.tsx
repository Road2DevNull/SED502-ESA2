import DrawingCanvas from '../components/DrawingCanvas';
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
  const { selectedWord, guesses, historyEndRef, canvasKey, choose, newRound, handleDrawingChange } = useGuesser();

  return (
    <section className="page">
      <h2>Raten</h2>
      <WordPicker onChoose={choose} onNewRound={newRound} />
      {!selectedWord && <p>Wähle ein Wort, um zu beginnen.</p>}
      {selectedWord && <DrawingCanvas key={canvasKey} onDrawingChange={handleDrawingChange} />}
      <ul className="guess-history">
        {guesses.map((item, index) => (
          <li
            key={`${item.guess}-${index}`}
            ref={index === guesses.length - 1 ? historyEndRef : null}
          >
            {item.guess}
          </li>
        ))}
      </ul>
    </section>
  );
}
