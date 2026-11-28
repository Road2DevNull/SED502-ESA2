import { GoogleGenAI } from '@google/genai';
import type { Request, Response } from 'express';

import {
  classifyUpstreamError,
  failStream,
  finishStream,
  GERMAN_OUTPUT_RULE,
  getApiKey,
  getModelName,
  GUESS_PROMPT_PATH,
  loadPrompt,
  readHeaderLine,
  sendJsonError,
  startStream,
  textChunks,
  toInlinePart,
  writeEvent,
} from './gemini.ts';
import type { HistoryEntry } from './types.ts';
import { isRecord, isValidCanvasImage, MAX_GUESS_LENGTH, parseHistory } from './validation.ts';

const GUESS_TEMPERATURE = 0.5;
const GUESS_MAX_OUTPUT_TOKENS = 180;
const GUESS_LINE_PATTERN = /^GUESS:\s*(.+)$/i;
const NON_ALPHANUMERIC_PATTERN = /[^\p{L}\p{N}]/gu;

type GuessRequest =
{
  image: string;
  history: HistoryEntry[];
};

/*
*****************************************************************************
*                               normalizeWord                               *
* ------------------------------------------------------------------------- *
* Normalizes a word so guesses can be compared without case or punctuation. *
* Returns: The lowercase word with only letters and digits.                 *
*****************************************************************************
*/
function normalizeWord(word: string): string
{
  return word.toLocaleLowerCase('de').normalize('NFKC').replace(NON_ALPHANUMERIC_PATTERN, '');
}

/*
*****************************************************************************
*                               parseGuessLine                              *
* ------------------------------------------------------------------------- *
* Reads the GUESS line that Gemini sends before the explanation.            *
* Returns: The guess, or null when the line does not contain one.           *
*****************************************************************************
*/
function parseGuessLine(line: string): string | null
{
  const guess = GUESS_LINE_PATTERN.exec(line.trim())?.[1]?.trim() ?? '';

  return guess ? guess.slice(0, MAX_GUESS_LENGTH) : null;
}

/*
*****************************************************************************
*                             parseGuessRequest                             *
* ------------------------------------------------------------------------- *
* Validates the body of POST /api/guess.                                    *
* Returns: The validated request or null when any field is invalid.         *
*****************************************************************************
*/
function parseGuessRequest(body: unknown): GuessRequest | null
{
  if (!isRecord(body)) return null;

  const { image } = body;
  const history = parseHistory(body.history);

  if (!isValidCanvasImage(image) || !history) return null;

  return { image, history };
}

/*
*****************************************************************************
*                            buildHistoryText                               *
* ------------------------------------------------------------------------- *
* Lists the earlier guesses and their feedback for the Gemini prompt.       *
* Returns: A text block that tells Gemini which terms to avoid.             *
*****************************************************************************
*/
function buildHistoryText(history: HistoryEntry[]): string
{
  if (!history.length) return '';

  const lines = history.map((item) =>
  {
    const note = item.feedback === 'close'
      ? ' (richtige Spur, aber nicht die Lösung)'
      : item.feedback === 'wrong'
        ? ' (falsch, bitte eine andere Richtung versuchen)'
        : '';

    return `- ${JSON.stringify(item.guess)}${note}`;
  });

  return `\nBisherige Vermutungen (nicht wiederholen):\n${lines.join('\n')}`;
}

/*
*****************************************************************************
*                             handleGuessRequest                            *
* ------------------------------------------------------------------------- *
* Handles POST /api/guess. The guess is checked for repeats before the      *
* explanation streams, so a repeated guess still gets a plain 409 answer.   *
* Returns: Nothing because the result is sent through the response object.  *
*****************************************************************************
*/
export async function handleGuessRequest(req: Request, res: Response): Promise<void>
{
  const apiKey = getApiKey();

  if (!apiKey)
  {
    sendJsonError(res, 500, 'missing_api_key');
    return;
  }

  const request = parseGuessRequest(req.body);

  if (!request)
  {
    sendJsonError(res, 400, 'invalid_request');
    return;
  }

  const controller = new AbortController();

  res.on('close', () => controller.abort());

  try
  {
    const systemInstruction = `${await loadPrompt(GUESS_PROMPT_PATH)}${GERMAN_OUTPUT_RULE}`;
    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream(
      {
        model: getModelName(),
        contents: [
          {
            role: 'user',
            parts: [
              { text: `Was stellt diese Zeichnung dar? Rate einen neuen deutschen Begriff.${buildHistoryText(request.history)}` },
              toInlinePart(request.image),
            ],
          },
        ],
        config:
        {
          systemInstruction,
          temperature: GUESS_TEMPERATURE,
          maxOutputTokens: GUESS_MAX_OUTPUT_TOKENS,
          abortSignal: controller.signal,
        },
      },
    );
    const chunks = textChunks(stream);
    const header = await readHeaderLine(chunks, parseGuessLine);

    if (!header) throw new Error('Gemini-Antwort ohne Vermutung');

    const normalizedGuess = normalizeWord(header.header);

    if (request.history.some((item) => normalizeWord(item.guess) === normalizedGuess))
    {
      controller.abort();
      sendJsonError(res, 409, 'duplicate_guess');
      return;
    }

    startStream(res);
    writeEvent(res, { type: 'guess', guess: header.header });
    await finishStream(res, chunks, header.rest);
  }
  catch (error)
  {
    if (controller.signal.aborted) return;

    console.error('Gemini-Fehler (Vermutung):', error);
    failStream(res, classifyUpstreamError(error));
  }
}
