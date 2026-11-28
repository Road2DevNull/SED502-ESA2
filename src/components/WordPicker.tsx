import { useWordInfo } from '../hooks/useWordInfo';
import { useWordPicker } from '../hooks/useWordPicker';

type WordPickerProps =
{
  selectedWord: string | null;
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
export default function WordPicker(
  {
    selectedWord,
    onChoose,
    onNewRound,
  }: WordPickerProps,
)
{
  const { words, isLoading, error, reload } = useWordPicker();
  const isLocked = selectedWord !== null;
  const isInitialLoad = words.length === 0 && isLoading;

  /*
  *****************************************************************************
  *                              handleNewRound                               *
  * ------------------------------------------------------------------------- *
  * Finishes the round and requests new word suggestions.                     *
  * Returns: Nothing because the function triggers callbacks as a side        *
  * effect.                                                                   *
  *****************************************************************************
  */
  function handleNewRound(): void
  {
    onNewRound();
    reload();
  }

  return (
    <section className="word-strip" aria-label="Zeichenwort auswählen">
      <div className="word-strip-heading">
        <span className="eyebrow">
          {isLocked ? 'DEIN ZEICHENWORT · FIXIERT' : 'WÄHLE DEIN ZEICHENWORT'}
        </span>
        <span className="word-strip-status">
          {isLocked ? '🔒 Auswahl gesperrt bis zur nächsten Runde' : 'Ein Klick startet die Runde'}
        </span>
      </div>

      <div className="word-strip-row" aria-busy={isLoading}>
        <div className={`word-strip-options${isLocked ? ' word-strip-locked' : ''}`}>
          {isLocked && <span className="locked-word">🔒 {selectedWord}</span>}
          {!isLocked && isInitialLoad && (
            <span className="word-strip-loading">Wörter werden geladen …</span>
          )}
          {!isLocked && words.map((word) => (
            <button
              type="button"
              className="word-strip-option"
              key={word}
              disabled={isLoading}
              onClick={() => onChoose(word)}
            >
              {word}
            </button>
          ))}
        </div>

        {isLocked ? (
          <button
            type="button"
            className="secondary-button word-reroll"
            onClick={handleNewRound}
          >
            ↻ Neue Runde
          </button>
        ) : (
          <button
            type="button"
            className="secondary-button word-reroll"
            onClick={reload}
            disabled={isLoading}
          >
            {isLoading ? 'Lade …' : '↻ Re-Roll'}
          </button>
        )}
      </div>

      {selectedWord && <WordInfoView key={selectedWord} word={selectedWord} />}

      {!isLocked && error && (
        <p className="word-strip-warning" role="status">{error}</p>
      )}
    </section>
  );
}
