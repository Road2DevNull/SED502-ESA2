import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import type { Response } from 'express';

import type { StreamEvent } from './types.ts';

export const DEFAULT_MODEL = 'gemini-2.5-flash';
export const GERMAN_OUTPUT_RULE = '\n\nDer Begriff nach GUESS: bleibt deutsch. Alle übrigen Texte schreibst du auf Deutsch.';
export const GUESS_PROMPT_PATH = fileURLToPath(new URL('./system-prompt.txt', import.meta.url));
export const COACH_PROMPT_PATH = fileURLToPath(new URL('./coach-prompt.txt', import.meta.url));

const STATUS_RATE_LIMITED = 429;
const STATUS_UNAVAILABLE = 503;
const STATUS_BAD_GATEWAY = 502;

export type HeaderResult<T> =
{
  header: T;
  rest: string;
};

export type UpstreamError =
{
  status: number;
  code: string;
};

/*
*****************************************************************************
*                                getApiKey                                  *
* ------------------------------------------------------------------------- *
* Reads the Gemini API key from the environment.                            *
* Returns: The key, or undefined when it is not configured.                 *
*****************************************************************************
*/
export function getApiKey(): string | undefined
{
  return process.env.GEMINI_API_KEY || undefined;
}

/*
*****************************************************************************
*                              getModelName                                 *
* ------------------------------------------------------------------------- *
* Chooses the Gemini model from the environment or the default.             *
* Returns: The model name used for every request.                           *
*****************************************************************************
*/
export function getModelName(): string
{
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
}

/*
*****************************************************************************
*                               loadPrompt                                  *
* ------------------------------------------------------------------------- *
* Reads a prompt file on every request so changes apply without a restart.  *
* Returns: The prompt text as UTF-8.                                        *
*****************************************************************************
*/
export function loadPrompt(promptPath: string): Promise<string>
{
  return readFile(promptPath, 'utf8');
}

/*
*****************************************************************************
*                               toInlinePart                                *
* ------------------------------------------------------------------------- *
* Converts a validated data URL into an inline image part for Gemini.       *
* Returns: The MIME type and base64 payload of the image.                   *
*****************************************************************************
*/
export function toInlinePart(image: string): { inlineData: { mimeType: string; data: string } }
{
  const mimeType = image.startsWith('data:image/png;') ? 'image/png' : 'image/jpeg';

  return { inlineData: { mimeType, data: image.slice(image.indexOf(',') + 1) } };
}

/*
*****************************************************************************
*                             classifyUpstreamError                         *
* ------------------------------------------------------------------------- *
* Maps a Gemini failure to a status code and a stable error code.           *
* Returns: The HTTP status and the code the client can translate.           *
*****************************************************************************
*/
export function classifyUpstreamError(error: unknown): UpstreamError
{
  const status = typeof error === 'object' && error !== null && 'status' in error
    ? error.status
    : undefined;

  if (status === STATUS_RATE_LIMITED) return { status: STATUS_RATE_LIMITED, code: 'rate_limited' };
  if (status === STATUS_UNAVAILABLE) return { status: STATUS_UNAVAILABLE, code: 'upstream_unavailable' };

  return { status: STATUS_BAD_GATEWAY, code: 'upstream_error' };
}

/*
*****************************************************************************
*                                textChunks                                 *
* ------------------------------------------------------------------------- *
* Turns the Gemini stream into a sequence of non-empty text pieces.         *
* Returns: An async generator that yields each text piece in order.         *
*****************************************************************************
*/
export async function* textChunks(stream: AsyncIterable<{ text?: string }>): AsyncGenerator<string>
{
  for await (const chunk of stream)
  {
    if (chunk.text) yield chunk.text;
  }
}

/*
*****************************************************************************
*                              readHeaderLine                               *
* ------------------------------------------------------------------------- *
* Reads the first non-empty line of a model answer, which carries the       *
* structured value (guess or grade) before the free text starts.            *
* Returns: The parsed header and the text that followed it, or null when    *
* the first line is missing or invalid.                                     *
*****************************************************************************
*/
export async function readHeaderLine<T>(
  chunks: AsyncGenerator<string>,
  parseLine: (line: string) => T | null,
): Promise<HeaderResult<T> | null>
{
  let buffer = '';

  for (;;)
  {
    const next = await chunks.next();

    buffer = buffer.trimStart();

    if (next.done)
    {
      const header = parseLine(buffer.trim());

      return header === null ? null : { header, rest: '' };
    }

    buffer += next.value;

    const lineEnd = buffer.indexOf('\n');

    if (lineEnd !== -1)
    {
      const header = parseLine(buffer.slice(0, lineEnd).trim());

      return header === null ? null : { header, rest: buffer.slice(lineEnd + 1) };
    }
  }
}

/*
*****************************************************************************
*                               sendJsonError                               *
* ------------------------------------------------------------------------- *
* Sends an error as JSON before any streaming has started.                  *
* Returns: Nothing because the response is written as a side effect.        *
*****************************************************************************
*/
export function sendJsonError(res: Response, status: number, code: string): void
{
  res.status(status).json({ error: code });
}

/*
*****************************************************************************
*                               writeEvent                                  *
* ------------------------------------------------------------------------- *
* Writes one newline-delimited JSON event to an open stream.                *
* Returns: Nothing because the event is written as a side effect.           *
*****************************************************************************
*/
export function writeEvent(res: Response, event: StreamEvent): void
{
  res.write(`${JSON.stringify(event)}\n`);
}

/*
*****************************************************************************
*                               startStream                                 *
* ------------------------------------------------------------------------- *
* Opens the NDJSON response so events can be sent as they arrive.           *
* Returns: Nothing because the headers are sent as a side effect.           *
*****************************************************************************
*/
export function startStream(res: Response): void
{
  res.status(200);
  res.type('application/x-ndjson');
  res.setHeader('Cache-Control', 'no-cache');
  res.flushHeaders();
}

/*
*****************************************************************************
*                               finishStream                                *
* ------------------------------------------------------------------------- *
* Sends the remaining text pieces and closes the stream with a done event.  *
* Returns: Nothing because the response is completed as a side effect.      *
*****************************************************************************
*/
export async function finishStream(
  res: Response,
  chunks: AsyncGenerator<string>,
  initialText: string,
): Promise<void>
{
  if (initialText) writeEvent(res, { type: 'text', text: initialText });

  for await (const text of chunks)
  {
    writeEvent(res, { type: 'text', text });
  }

  writeEvent(res, { type: 'done' });
  res.end();
}

/*
*****************************************************************************
*                              failStream                                   *
* ------------------------------------------------------------------------- *
* Answers a failed Gemini call with JSON, or with an error event when the   *
* stream has already started.                                               *
* Returns: Nothing because the response is completed as a side effect.      *
*****************************************************************************
*/
export function failStream(res: Response, upstream: UpstreamError): void
{
  if (res.headersSent)
  {
    writeEvent(res, { type: 'error', error: upstream.code });
    res.end();

    return;
  }

  sendJsonError(res, upstream.status, upstream.code);
}
