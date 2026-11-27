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
    return <p className="word-info" role="status">Wortinfo wird geladen …</p>;
  }

  if (status === 'error' || !info)
  {
    return (
      <div className="word-info word-info-error">
        <p role="alert">{error}</p>
        <button type="button" className="secondary-button" onClick={retry}>Wiederholen</button>
      </div>
    );
  }

  return (
    <section className="word-info" aria-label="Wortinfo">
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
      <section className="word-strip word-strip-locked" aria-label="Zeichenwort">
        <p className="locked-word">Dein Wort: {lockedWord}</p>
        <WordInfoView key={lockedWord} word={lockedWord} />
        <button type="button" className="secondary-button" onClick={handleNewRound}>Neue Runde</button>
      </section>
    );
  }

  return (
    <section className="word-strip" aria-label="Zeichenwort auswählen">
      <div className="word-strip-row">
        <ul className="word-strip-options">
          {words.map((word) => (
            <li key={word}>
              <button type="button" className="word-strip-option" onClick={() => handleChoose(word)}>{word}</button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="secondary-button word-reroll"
          aria-label="Neue Wörter vorschlagen"
          title="Neue Wörter vorschlagen"
          onClick={reroll}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
