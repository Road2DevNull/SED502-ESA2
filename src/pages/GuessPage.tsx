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
  const { selectedWord, guesses, status, historyEndRef, newRound } = useGuesser();

  return (
    <section>
      <h2>Raten</h2>
      <p>{selectedWord ? `Wort: ${selectedWord}` : 'Wähle ein Wort, um zu beginnen.'}</p>
      <p>Status: {status}</p>
      <ul>
        {guesses.map((item, index) => (
          <li
            key={`${item.guess}-${index}`}
            ref={index === guesses.length - 1 ? historyEndRef : null}
          >
            {item.guess}
          </li>
        ))}
      </ul>
      <button type="button" onClick={newRound}>Neue Runde</button>
    </section>
  );
}
