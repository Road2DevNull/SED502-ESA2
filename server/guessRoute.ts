import { readFileSync } from 'node:fs';

import type { Request, Response } from 'express';

import type { GeminiConfig } from './gemini.ts';
import { validateGuessBody } from './validation.ts';
import type { DrawingValidation, ValidDrawing } from './validation.ts';
import type { ErrorResponse, GuessResponse } from './types.ts';

const SYSTEM_PROMPT_URL = new URL('./system-prompt.txt', import.meta.url);
const GUESS_QUESTION = 'Welches deutsche Wort ist auf diesem Bild gezeichnet?';
const MAX_GUESS_LENGTH = 60;
const EMPTY_GUESS_MESSAGE = 'Die KI hat kein Wort erkannt. Bitte versuche es erneut.';
const UNAVAILABLE_MESSAGE = 'Der KI-Dienst ist gerade nicht erreichbar. Bitte versuche es erneut.';

/*
*****************************************************************************
*                            loadSystemPrompt                               *
* ------------------------------------------------------------------------- *
* Reads the system prompt that tells Gemini how to guess the drawing.       *
* Returns: The trimmed prompt text so it can be sent with every request.    *
*****************************************************************************
*/
export function loadSystemPrompt(): string
{
  return readFileSync(SYSTEM_PROMPT_URL, 'utf8').trim();
}

/*
*****************************************************************************
*                           createGuessHandler                              *
* ------------------------------------------------------------------------- *
* Creates the POST /api/guess handler that asks Gemini to guess a drawing.  *
* Returns: An Express handler that answers { guess } on success, 400 for    *
* invalid input and 502 when Gemini fails, without exposing upstream errors.*
*****************************************************************************
*/
export function createGuessHandler(gemini: GeminiConfig, systemPrompt: string)
{
  return async (request: Request, response: Response<GuessResponse | ErrorResponse>): Promise<void> =>
  {
    const validation: DrawingValidation = validateGuessBody(request.body);

    if (!validation.isValid)
    {
      response.status(400).json({ error: validation.error });
      return;
    }

    try
    {
      const guess = await requestGuess(gemini, systemPrompt, validation);

      if (!guess)
      {
        response.status(502).json({ error: EMPTY_GUESS_MESSAGE });
        return;
      }

      response.status(200).json({ guess });
    }
    catch (error: unknown)
    {
      console.error('Gemini guess request failed:', describeError(error));
      response.status(502).json({ error: UNAVAILABLE_MESSAGE });
    }
  };
}

/*
*****************************************************************************
*                             requestGuess                                  *
* ------------------------------------------------------------------------- *
* Sends the drawing and the system prompt to Gemini and reads the guess.    *
* Returns: The trimmed guess, capped in length, or an empty string when     *
* Gemini returned no text.                                                  *
*****************************************************************************
*/
async function requestGuess(
  gemini: GeminiConfig,
  systemPrompt: string,
  drawing: ValidDrawing,
): Promise<string>
{
  const response = await gemini.client.models.generateContent({
    model: gemini.model,
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType: drawing.mimeType, data: drawing.data } },
          { text: GUESS_QUESTION },
        ],
      },
    ],
    config: { systemInstruction: systemPrompt },
  });

  return (response.text ?? '').trim().slice(0, MAX_GUESS_LENGTH);
}

/*
*****************************************************************************
*                              describeError                                *
* ------------------------------------------------------------------------- *
* Turns a caught value into a short message for the server log.             *
* Returns: The error message, or a fallback text for values that are not    *
* Error objects.                                                            *
*****************************************************************************
*/
function describeError(error: unknown): string
{
  return error instanceof Error ? error.message : 'unbekannter Fehler';
}
