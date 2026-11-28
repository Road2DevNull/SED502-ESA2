import { GoogleGenAI } from '@google/genai';
import type { Request, Response } from 'express';

import {
  classifyUpstreamError,
  COACH_PROMPT_PATH,
  failStream,
  finishStream,
  GERMAN_OUTPUT_RULE,
  getApiKey,
  getModelName,
  loadPrompt,
  readHeaderLine,
  sendJsonError,
  startStream,
  textChunks,
  toInlinePart,
  writeEvent,
} from './gemini.ts';
import { isRecord, isValidCanvasImage } from './validation.ts';

const COACH_TEMPERATURE = 0.4;
const COACH_MAX_OUTPUT_TOKENS = 400;
const MIN_GRADE = 1;
const MAX_GRADE = 6;
const NOTE_LINE_PATTERN = /^NOTE:\s*(\d)$/i;

type CoachRequest =
{
  image: string;
};

/*
*****************************************************************************
*                               parseNoteLine                               *
* ------------------------------------------------------------------------- *
* Reads the NOTE line that Bot Ross sends before the feedback text.         *
* Returns: The grade from 1 to 6, or null when the line is not valid.       *
*****************************************************************************
*/
function parseNoteLine(line: string): number | null
{
  const match = NOTE_LINE_PATTERN.exec(line.trim());

  if (!match) return null;

  const grade = Number(match[1]);

  return grade >= MIN_GRADE && grade <= MAX_GRADE ? grade : null;
}

/*
*****************************************************************************
*                             parseCoachRequest                             *
* ------------------------------------------------------------------------- *
* Validates the body of POST /api/coach.                                    *
* Returns: The validated request or null when any field is invalid.         *
*****************************************************************************
*/
function parseCoachRequest(body: unknown): CoachRequest | null
{
  if (!isRecord(body)) return null;

  const { image } = body;

  if (!isValidCanvasImage(image)) return null;

  return { image };
}

/*
*****************************************************************************
*                            handleCoachRequest                             *
* ------------------------------------------------------------------------- *
* Handles POST /api/coach. The grade is sent first and the feedback streams *
* afterwards.                                                               *
* Returns: Nothing because the result is sent through the response object.  *
*****************************************************************************
*/
export async function handleCoachRequest(req: Request, res: Response): Promise<void>
{
  const apiKey = getApiKey();

  if (!apiKey)
  {
    sendJsonError(res, 500, 'missing_api_key');
    return;
  }

  const request = parseCoachRequest(req.body);

  if (!request)
  {
    sendJsonError(res, 400, 'invalid_request');
    return;
  }

  const controller = new AbortController();

  res.on('close', () => controller.abort());

  try
  {
    const systemInstruction = `${await loadPrompt(COACH_PROMPT_PATH)}${GERMAN_OUTPUT_RULE}`;
    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream(
      {
        model: getModelName(),
        contents: [
          {
            role: 'user',
            parts: [
              { text: 'Bewerte diese Zeichnung eines Schülers.' },
              toInlinePart(request.image),
            ],
          },
        ],
        config:
        {
          systemInstruction,
          temperature: COACH_TEMPERATURE,
          maxOutputTokens: COACH_MAX_OUTPUT_TOKENS,
          abortSignal: controller.signal,
        },
      },
    );
    const chunks = textChunks(stream);
    const header = await readHeaderLine(chunks, parseNoteLine);

    if (!header) throw new Error('Gemini-Antwort ohne Note');

    startStream(res);
    writeEvent(res, { type: 'grade', grade: header.header });
    await finishStream(res, chunks, header.rest);
  }
  catch (error)
  {
    if (controller.signal.aborted) return;

    console.error('Gemini-Fehler (Coach):', error);
    failStream(res, classifyUpstreamError(error));
  }
}
