import { errorMessageFor, HttpStatusError } from './errorMessages';
import type { CoachResult } from './types';

export type CoachEvent =
  | { type: 'text'; text: string }
  | ({ type: 'grade' } & CoachResult)
  | { type: 'done' };

export const COACH_FALLBACK_MESSAGE = 'Die Bewertung ist fehlgeschlagen. Bitte versuche es erneut.';
export const INCOMPLETE_STREAM_MESSAGE = 'Die Bewertung wurde unterbrochen. Bitte versuche es erneut.';

const MIN_GRADE = 1;
const MAX_GRADE = 6;
const NETWORK_MESSAGE = 'Der Server ist gerade nicht erreichbar. Bitte versuche es erneut.';
const INVALID_STREAM_MESSAGE = 'Die Antwort der KI konnte nicht gelesen werden. Bitte versuche es erneut.';

export class StreamFailure extends Error {}

/*
*****************************************************************************
*                                 isRecord                                  *
* ------------------------------------------------------------------------- *
* Checks whether a parsed JSON value is an object that can hold fields.     *
* Returns: True for objects, so their fields can be read as unknown.        *
*****************************************************************************
*/
function isRecord(value: unknown): value is Record<string, unknown>
{
  return typeof value === 'object' && value !== null;
}

/*
*****************************************************************************
*                                isValidGrade                               *
* ------------------------------------------------------------------------- *
* Checks whether a value is a school grade from 1 to 6.                     *
* Returns: True or false so the value can be narrowed to a number.          *
*****************************************************************************
*/
function isValidGrade(value: unknown): value is number
{
  return typeof value === 'number'
    && Number.isInteger(value)
    && value >= MIN_GRADE
    && value <= MAX_GRADE;
}

/*
*****************************************************************************
*                                 isStringArray                             *
* ------------------------------------------------------------------------- *
* Checks whether a value is an array that contains only strings.            *
* Returns: True or false so the tips can be narrowed to string[].           *
*****************************************************************************
*/
function isStringArray(value: unknown): value is string[]
{
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/*
*****************************************************************************
*                               parseCoachEvent                             *
* ------------------------------------------------------------------------- *
* Validates one decoded NDJSON event of the coach endpoint.                 *
* Returns: The validated event. An error event throws a StreamFailure with  *
* the message of the server.                                                *
*****************************************************************************
*/
export function parseCoachEvent(value: unknown): CoachEvent
{
  if (!isRecord(value)) throw new StreamFailure(INVALID_STREAM_MESSAGE);

  switch (value.type)
  {
    case 'text':
      if (typeof value.text === 'string') return { type: 'text', text: value.text };
      break;
    case 'grade':
      if (isValidGrade(value.grade) && typeof value.strengths === 'string' && isStringArray(value.tips))
      {
        return { type: 'grade', grade: value.grade, strengths: value.strengths, tips: value.tips };
      }
      break;
    case 'done':
      return { type: 'done' };
    case 'error':
      throw new StreamFailure(typeof value.error === 'string' ? value.error : COACH_FALLBACK_MESSAGE);
    default:
      break;
  }

  throw new StreamFailure(INVALID_STREAM_MESSAGE);
}

/*
*****************************************************************************
*                               parseCoachLine                              *
* ------------------------------------------------------------------------- *
* Decodes one NDJSON line and validates the event it contains.              *
* Returns: The validated event, or a StreamFailure for invalid JSON.        *
*****************************************************************************
*/
function parseCoachLine(line: string): CoachEvent
{
  let value: unknown;

  try
  {
    value = JSON.parse(line);
  }
  catch
  {
    throw new StreamFailure(INVALID_STREAM_MESSAGE);
  }

  return parseCoachEvent(value);
}

/*
*****************************************************************************
*                              readHttpErrorMessage                         *
* ------------------------------------------------------------------------- *
* Reads the German error message of a failed response, or a fallback.       *
* Returns: The server message from the JSON body, or the message for the    *
* HTTP status when the body cannot be read.                                 *
*****************************************************************************
*/
async function readHttpErrorMessage(response: Response): Promise<string>
{
  const fallback = errorMessageFor(new HttpStatusError(response.status), COACH_FALLBACK_MESSAGE);
  let body: unknown;

  try
  {
    body = await response.json();
  }
  catch
  {
    return fallback;
  }

  return isRecord(body) && typeof body.error === 'string' ? body.error : fallback;
}

/*
*****************************************************************************
*                               readCoachStream                             *
* ------------------------------------------------------------------------- *
* Posts a request to the coach endpoint and yields the NDJSON events.       *
* Returns: An async generator of validated events. It ends after the done   *
* event and throws a StreamFailure on errors or an incomplete stream.       *
*****************************************************************************
*/
export async function* readCoachStream(
  url: string,
  body: unknown,
  signal: AbortSignal,
): AsyncGenerator<CoachEvent>
{
  let response: Response;

  try
  {
    response = await fetch(url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
  }
  catch (error: unknown)
  {
    if (signal.aborted) throw error;

    throw new StreamFailure(NETWORK_MESSAGE);
  }

  if (!response.ok) throw new StreamFailure(await readHttpErrorMessage(response));
  if (!response.body) throw new StreamFailure(INVALID_STREAM_MESSAGE);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  try
  {
    for (;;)
    {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += value;

      const lines = buffer.split('\n');

      buffer = lines.pop() ?? '';

      for (const line of lines)
      {
        if (!line.trim()) continue;

        const event = parseCoachLine(line);

        yield event;

        if (event.type === 'done') return;
      }
    }
  }
  finally
  {
    await reader.cancel().catch(() => undefined);
  }

  throw new StreamFailure(INCOMPLETE_STREAM_MESSAGE);
}
