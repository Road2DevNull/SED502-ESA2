import { readFile } from 'node:fs/promises';

import type { Request, Response } from 'express';

import type { GeminiConfig } from './gemini.ts';
import { parseCoachGrade, validateCoachBody } from './validation.ts';
import type { DrawingValidation, ValidDrawing } from './validation.ts';
import type { CoachEvent, ErrorResponse } from './types.ts';

const COACH_PROMPT_URL = new URL('./coach-prompt.txt', import.meta.url);
const COACH_QUESTION = 'Bewerte diese Zeichnung eines Schülers.';
const NDJSON_CONTENT_TYPE = 'application/x-ndjson';
const UNAVAILABLE_MESSAGE = 'Der KI-Dienst ist gerade nicht erreichbar. Bitte versuche es erneut.';
const INVALID_RESULT_MESSAGE = 'Die KI hat keine gültige Bewertung geliefert. Bitte versuche es erneut.';

/*
*****************************************************************************
*                             loadCoachPrompt                               *
* ------------------------------------------------------------------------- *
* Reads the coach prompt on every request, so edits apply without restart.  *
* Returns: The trimmed prompt text.                                         *
*****************************************************************************
*/
async function loadCoachPrompt(): Promise<string>
{
  return (await readFile(COACH_PROMPT_URL, 'utf8')).trim();
}

/*
*****************************************************************************
*                              startCoachStream                             *
* ------------------------------------------------------------------------- *
* Asks Gemini for the grade and returns its text stream.                    *
* Returns: The stream of text chunks, which fails before any output is sent.*
*****************************************************************************
*/
async function startCoachStream(gemini: GeminiConfig, drawing: ValidDrawing, signal: AbortSignal)
{
  const systemInstruction = await loadCoachPrompt();

  return gemini.client.models.generateContentStream({
    model: gemini.model,
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType: drawing.mimeType, data: drawing.data } },
          { text: COACH_QUESTION },
        ],
      },
    ],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      abortSignal: signal,
    },
  });
}

/*
*****************************************************************************
*                               writeEvent                                  *
* ------------------------------------------------------------------------- *
* Writes one NDJSON line to the response so the client gets it right away.  *
* Returns: Nothing because the function writes to the response as a side    *
* effect.                                                                   *
*****************************************************************************
*/
function writeEvent(response: Response, event: CoachEvent): void
{
  response.write(`${JSON.stringify(event)}\n`);
}

/*
*****************************************************************************
*                            createCoachHandler                             *
* ------------------------------------------------------------------------- *
* Creates the POST /api/coach handler. It streams the coach text as NDJSON, *
* then sends the validated grade and done. Errors before the stream starts  *
* are JSON; errors during the stream are sent as an error event.            *
* Returns: An Express handler for the coach endpoint.                       *
*****************************************************************************
*/
export function createCoachHandler(gemini: GeminiConfig)
{
  return async (request: Request, response: Response<ErrorResponse>): Promise<void> =>
  {
    const validation: DrawingValidation = validateCoachBody(request.body);

    if (!validation.isValid)
    {
      response.status(400).json({ error: validation.error });
      return;
    }

    const controller = new AbortController();
    response.on('close', () => controller.abort());

    let stream: Awaited<ReturnType<typeof startCoachStream>>;

    try
    {
      stream = await startCoachStream(gemini, validation, controller.signal);
    }
    catch (error: unknown)
    {
      console.error('Gemini coach request failed:', error instanceof Error ? error.message : 'unbekannter Fehler');
      response.status(502).json({ error: UNAVAILABLE_MESSAGE });
      return;
    }

    response.status(200);
    response.type(NDJSON_CONTENT_TYPE);
    response.flushHeaders();

    try
    {
      let fullText = '';

      for await (const chunk of stream)
      {
        const text = chunk.text ?? '';

        if (!text) continue;

        fullText += text;
        writeEvent(response, { type: 'text', text });
      }

      const result = parseCoachGrade(fullText);

      if (result)
      {
        writeEvent(response, { type: 'grade', ...result });
        writeEvent(response, { type: 'done' });
      }
      else
      {
        writeEvent(response, { type: 'error', error: INVALID_RESULT_MESSAGE });
      }
    }
    catch (error: unknown)
    {
      if (controller.signal.aborted) return;

      console.error('Gemini coach stream failed:', error instanceof Error ? error.message : 'unbekannter Fehler');
      writeEvent(response, { type: 'error', error: UNAVAILABLE_MESSAGE });
    }

    response.end();
  };
}
