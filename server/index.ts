import 'dotenv/config';

import express from 'express';
import type { NextFunction, Request, Response } from 'express';

import { createGeminiClient } from './gemini.ts';
import type { GeminiConfig } from './gemini.ts';
import { createGuessHandler, loadSystemPrompt } from './guessRoute.ts';
import { createCoachHandler } from './coachRoute.ts';
import { handleGetRounds, handlePostRound } from './roundsRoute.ts';
import { handleGetWordInfo } from './wordInfoRoute.ts';
import { isRecord } from './validation.ts';
import type { ErrorResponse, HealthResponse } from './types.ts';

const SERVER_PORT = 3001;
// A 2 MB image is about 2.7 MB as base64, so the JSON limit leaves room for the envelope.
const JSON_BODY_LIMIT = '3mb';

const BODY_ERROR_RESPONSES: Record<string, { status: number; error: string }> = {
  'entity.too.large': { status: 413, error: 'Die Anfrage ist zu groß.' },
  'entity.parse.failed': { status: 400, error: 'Die Anfrage ist kein gültiges JSON.' },
};

/*
*****************************************************************************
*                               handleHealth                                *
* ------------------------------------------------------------------------- *
* Answers the health check so the server can be verified.                   *
* Returns: Nothing because the function sends the response as a side effect.*
*****************************************************************************
*/
function handleHealth(_request: Request, response: Response<HealthResponse>): void
{
  response.status(200).json({ status: 'ok' });
}

/*
*****************************************************************************
*                              handleBodyError                              *
* ------------------------------------------------------------------------- *
* Converts JSON parsing and size errors into the consistent error shape.    *
* Returns: Nothing because the function sends the response as a side effect.*
*****************************************************************************
*/
function handleBodyError(
  error: unknown,
  _request: Request,
  response: Response<ErrorResponse>,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express needs four parameters to treat this as error middleware.
  _next: NextFunction,
): void
{
  const errorType = isRecord(error) ? error.type : undefined;
  const bodyError = typeof errorType === 'string' ? BODY_ERROR_RESPONSES[errorType] : undefined;

  if (!bodyError)
  {
    console.error('Unexpected server error:', error instanceof Error ? error.message : 'unbekannter Fehler');
    response.status(500).json({ error: 'Interner Serverfehler.' });
    return;
  }

  response.status(bodyError.status).json({ error: bodyError.error });
}

/*
*****************************************************************************
*                                startServer                                *
* ------------------------------------------------------------------------- *
* Checks the configuration, builds the Express app and starts listening.    *
* Returns: Nothing because the function starts the server as a side effect; *
* it exits with code 1 when the configuration is missing.                   *
*****************************************************************************
*/
function startServer(): void
{
  let gemini: GeminiConfig;
  let systemPrompt: string;

  try
  {
    gemini = createGeminiClient();
    systemPrompt = loadSystemPrompt();
  }
  catch (error: unknown)
  {
    console.error(error instanceof Error ? error.message : 'Unbekannter Startfehler.');
    process.exit(1);
  }

  const app = express();

  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.get('/api/health', handleHealth);
  app.post('/api/guess', createGuessHandler(gemini, systemPrompt));
  app.post('/api/coach', createCoachHandler(gemini));
  app.get('/api/rounds', handleGetRounds);
  app.post('/api/rounds', handlePostRound);
  app.get('/api/word-info', handleGetWordInfo);
  app.use(handleBodyError);

  app.listen(SERVER_PORT, () =>
  {
    console.log(`pAIn-t Server läuft auf http://localhost:${SERVER_PORT}`);
  });
}

startServer();
