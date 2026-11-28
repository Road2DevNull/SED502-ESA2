import type { Feedback, HistoryEntry, RoundGuess, RoundInput } from './types.ts';

export const MAX_CANVAS_IMAGE_LENGTH = 900_000;
export const MAX_ROUND_IMAGE_LENGTH = 3_000_000;
export const MAX_HISTORY_ENTRIES = 12;
export const MAX_GUESS_LENGTH = 100;
export const MAX_EXPLANATION_LENGTH = 500;
export const MAX_ROUND_WORD_LENGTH = 100;
export const MAX_ROUND_GUESSES = 100;

const CANVAS_IMAGE_PATTERN = /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const ROUND_IMAGE_PATTERN = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const FEEDBACK_VALUES: readonly string[] = ['close', 'wrong', 'accepted'];

/*
*****************************************************************************
*                                  isRecord                                 *
* ------------------------------------------------------------------------- *
* Checks whether an unknown value is a non-null object.                     *
* Returns: True or false so callers can read properties after narrowing.    *
*****************************************************************************
*/
export function isRecord(value: unknown): value is Record<string, unknown>
{
  return typeof value === 'object' && value !== null;
}

/*
*****************************************************************************
*                                 isFeedback                                *
* ------------------------------------------------------------------------- *
* Checks whether a value is one of the known feedback markers.              *
* Returns: True or false so the value can be narrowed to Feedback.          *
*****************************************************************************
*/
function isFeedback(value: unknown): value is Feedback
{
  return typeof value === 'string' && FEEDBACK_VALUES.includes(value);
}

/*
*****************************************************************************
*                           parseOptionalFeedback                           *
* ------------------------------------------------------------------------- *
* Reads the optional feedback marker of a guess entry.                      *
* Returns: The feedback, undefined when none was sent, or null when the     *
* value is not a known marker.                                              *
*****************************************************************************
*/
function parseOptionalFeedback(value: unknown): Feedback | undefined | null
{
  if (value === undefined) return undefined;

  return isFeedback(value) ? value : null;
}

/*
*****************************************************************************
*                           isValidCanvasImage                              *
* ------------------------------------------------------------------------- *
* Checks whether a value is a size-limited PNG or JPEG data URL.            *
* Returns: True or false so the route handler can reject invalid images.    *
*****************************************************************************
*/
export function isValidCanvasImage(value: unknown): value is string
{
  return typeof value === 'string'
    && value.length <= MAX_CANVAS_IMAGE_LENGTH
    && CANVAS_IMAGE_PATTERN.test(value);
}

/*
*****************************************************************************
*                               parseHistory                                *
* ------------------------------------------------------------------------- *
* Validates the earlier guesses that the client sends with a new request.   *
* Returns: The validated history, an empty list when none was sent, or null *
* when the payload is invalid.                                              *
*****************************************************************************
*/
export function parseHistory(value: unknown): HistoryEntry[] | null
{
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_HISTORY_ENTRIES) return null;

  const history: HistoryEntry[] = [];

  for (const item of value)
  {
    if (!isRecord(item) || typeof item.guess !== 'string') return null;

    const { guess } = item;
    const feedback = parseOptionalFeedback(item.feedback);

    if (guess.length > MAX_GUESS_LENGTH || feedback === null) return null;

    history.push(feedback === undefined ? { guess } : { guess, feedback });
  }

  return history;
}

/*
*****************************************************************************
*                              parseRoundGuesses                            *
* ------------------------------------------------------------------------- *
* Validates the guesses of a finished round before they are stored.         *
* Returns: The validated guesses or null when one entry is invalid.         *
*****************************************************************************
*/
function parseRoundGuesses(value: unknown): RoundGuess[] | null
{
  if (!Array.isArray(value) || value.length > MAX_ROUND_GUESSES) return null;

  const guesses: RoundGuess[] = [];

  for (const item of value)
  {
    if (!isRecord(item)) return null;

    const { guess, explanation, feedback } = item;

    if (typeof guess !== 'string' || guess.length > MAX_GUESS_LENGTH) return null;
    if (typeof explanation !== 'string' || explanation.length > MAX_EXPLANATION_LENGTH) return null;

    const parsedFeedback = parseOptionalFeedback(feedback);

    if (parsedFeedback === null) return null;

    guesses.push(
      parsedFeedback === undefined
        ? { guess, explanation }
        : { guess, explanation, feedback: parsedFeedback },
    );
  }

  return guesses;
}

/*
*****************************************************************************
*                              parseRoundInput                              *
* ------------------------------------------------------------------------- *
* Validates the body of POST /api/rounds before anything is written.        *
* Returns: The validated round or null when the body is invalid.            *
*****************************************************************************
*/
export function parseRoundInput(value: unknown): RoundInput | null
{
  if (!isRecord(value)) return null;

  const { word, image, startedAt, solved } = value;

  if (typeof word !== 'string') return null;

  const trimmedWord = word.trim();

  if (!trimmedWord || trimmedWord.length > MAX_ROUND_WORD_LENGTH) return null;

  const hasValidImage = image === undefined || image === null
    || (typeof image === 'string'
      && image.length <= MAX_ROUND_IMAGE_LENGTH
      && ROUND_IMAGE_PATTERN.test(image));

  if (!hasValidImage) return null;

  const guesses = parseRoundGuesses(value.guesses);

  if (!guesses) return null;

  const validStartedAt = typeof startedAt === 'string' && !Number.isNaN(Date.parse(startedAt))
    ? startedAt
    : null;

  return {
    word: trimmedWord,
    image: typeof image === 'string' ? image : null,
    guesses,
    startedAt: validStartedAt,
    solved: solved === true,
  };
}
