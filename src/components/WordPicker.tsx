import { useWordInfo } from '../hooks/useWordInfo';
import { useWordPicker } from '../hooks/useWordPicker';

type WordPickerProps =
{
  onChoose: (word: string) => void;
  onNewRound: () => void;
};

type WordInfoViewProps =
{
  word: string;
};

/*
*****************************************************************************
*                              WordInfoView                                 *
* ------------------------------------------------------------------------- *
* Shows the word type, definition and example, with loading and error UI.   *
* Returns: The info JSX so the player can read the meaning of the word.     *
*****************************************************************************
*/
function WordInfoView({ word }: WordInfoViewProps)
{
  const { info, status, error, retry } = useWordInfo(word);

  if (status === 'loading')
  {
    return <p role="status">Wortinfo wird geladen …</p>;
  }

  if (status === 'error' || !info)
  {
    return (
      <div>
        <p role="alert">{error}</p>
        <button type="button" onClick={retry}>Wiederholen</button>
      </div>
    );
  }

  return (
    <section aria-label="Wortinfo">
      <p>Wortart: {info.type}</p>
      <p>Bedeutung: {info.definition}</p>
      {info.example && <p>Beispiel: {info.example}</p>}
    </section>
  );
}

/*
*****************************************************************************
*                                WordPicker                                 *
* ------------------------------------------------------------------------- *
* Renders the word suggestions and the locked word of the round.            *
* Returns: The section JSX so the guess page can start and restart rounds.  *
*****************************************************************************
*/
export default function WordPicker({ onChoose, onNewRound }: WordPickerProps)
{
  const { words, lockedWord, reroll, lock, unlock } = useWordPicker();

  /*
  *****************************************************************************
  *                              handleChoose                                 *
  * ------------------------------------------------------------------------- *
  * Locks the word and starts the round.                                      *
  * Returns: Nothing because the function triggers callbacks as a side effect.*
  *****************************************************************************
  */
  function handleChoose(word: string): void
  {
    lock(word);
    onChoose(word);
  }

  /*
  *****************************************************************************
  *                             handleNewRound                                *
  * ------------------------------------------------------------------------- *
  * Releases the word and resets the round.                                   *
  * Returns: Nothing because the function triggers callbacks as a side effect.*
  *****************************************************************************
  */
  function handleNewRound(): void
  {
    unlock();
    onNewRound();
  }

  if (lockedWord)
  {
    return (
      <section aria-label="Zeichenwort">
        <p>Dein Wort: {lockedWord}</p>
        <WordInfoView key={lockedWord} word={lockedWord} />
        <button type="button" onClick={handleNewRound}>Neue Runde</button>
      </section>
    );
  }

  return (
    <section aria-label="Zeichenwort auswählen">
      <ul>
        {words.map((word) => (
          <li key={word}>
            <button type="button" onClick={() => handleChoose(word)}>{word}</button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={reroll}>Neu würfeln</button>
    </section>
  );
}
