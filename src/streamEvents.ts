import { ApiFailure, isRecord, readErrorCode } from './apiUtils';

export type StreamEvent =
  | { type: 'guess'; guess: string }
  | { type: 'grade'; grade: number }
  | { type: 'text'; text: string }
  | { type: 'done' }
  | { type: 'error'; error: string };

const MIN_GRADE = 1;
const MAX_GRADE = 6;

/*
*****************************************************************************
*                               isValidGrade                                *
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
*                             parseStreamEvent                              *
* ------------------------------------------------------------------------- *
* Validates one unknown NDJSON event of the streaming backend.              *
* Returns: The validated event so the consumers never handle untrusted      *
* data.                                                                     *
*****************************************************************************
*/
export function parseStreamEvent(value: unknown): StreamEvent
{
  if (!isRecord(value)) throw new ApiFailure('invalid_stream');

  switch (value.type)
  {
    case 'guess':
      if (typeof value.guess === 'string') return { type: 'guess', guess: value.guess };
      break;
    case 'grade':
      if (isValidGrade(value.grade)) return { type: 'grade', grade: value.grade };
      break;
    case 'text':
      if (typeof value.text === 'string') return { type: 'text', text: value.text };
      break;
    case 'done':
      return { type: 'done' };
    case 'error':
      if (typeof value.error === 'string') return { type: 'error', error: value.error };
      break;
    default:
      break;
  }

  throw new ApiFailure('invalid_stream');
}

/*
*****************************************************************************
*                              parseStreamLine                              *
* ------------------------------------------------------------------------- *
* Parses one NDJSON line into a stream event.                               *
* Returns: The validated event, or an ApiFailure when the line is not valid *
* JSON.                                                                     *
*****************************************************************************
*/
function parseStreamLine(line: string): StreamEvent
{
  let value: unknown;

  try
  {
    value = JSON.parse(line);
  }
  catch
  {
    throw new ApiFailure('invalid_stream');
  }

  return parseStreamEvent(value);
}

/*
*****************************************************************************
*                               requestStream                               *
* ------------------------------------------------------------------------- *
* Posts a request and yields the events of the NDJSON response.             *
* Returns: An async generator that yields events until done and throws an   *
* ApiFailure on errors or an incomplete stream.                             *
*****************************************************************************
*/
export async function* requestStream(
  url: string,
  body: unknown,
  signal: AbortSignal,
): AsyncGenerator<StreamEvent>
{
  const response = await fetch(url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
    .catch((error: unknown) =>
    {
      if (signal.aborted) throw error;

      throw new ApiFailure('network');
    });

  if (!response.ok) throw new ApiFailure(await readErrorCode(response));
  if (!response.body) throw new ApiFailure('invalid_stream');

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

        const event = parseStreamLine(line);

        if (event.type === 'error') throw new ApiFailure(event.error);

        yield event;

        if (event.type === 'done') return;
      }
    }
  }
  finally
  {
    await reader.cancel().catch(() => undefined);
  }

  throw new ApiFailure('stream_incomplete');
}
