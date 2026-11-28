import 'dotenv/config';

import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

import { handleCoachRequest } from './coachRoute.ts';
import { sendJsonError } from './gemini.ts';
import { handleGuessRequest } from './guessRoute.ts';
import { getRoundImage, getRounds, postRound } from './roundsRoute.ts';
import { isRecord } from './validation.ts';
import { handleGetWordInfo } from './wordInfoRoute.ts';

const PORT = 3001;
const CLIENT_ORIGIN = 'http://localhost:5173';
const JSON_BODY_LIMIT = '4mb';
const ENTITY_TOO_LARGE = 'entity.too.large';

const app = express();

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: JSON_BODY_LIMIT }));

app.post('/api/guess', handleGuessRequest);
app.post('/api/coach', handleCoachRequest);
app.get('/api/rounds', getRounds);
app.get('/api/word-info', handleGetWordInfo);
app.post('/api/rounds', postRound);
app.get('/api/rounds/:id/image', getRoundImage);

/*
*****************************************************************************
*                               getErrorInfo                                *
* ------------------------------------------------------------------------- *
* Reads the status and type that body-parser attaches to its errors.        *
* Returns: The client status and error type, or null when unknown.          *
*****************************************************************************
*/
function getErrorInfo(error: unknown): { status: number; type: string } | null
{
  if (!isRecord(error) || typeof error.status !== 'number') return null;

  return { status: error.status, type: typeof error.type === 'string' ? error.type : '' };
}

/*
*****************************************************************************
*                            handleRequestError                             *
* ------------------------------------------------------------------------- *
* Answers errors raised outside the route handlers, such as invalid JSON.   *
* Returns: Nothing because a JSON error code is sent through the response.  *
* The stack trace and file paths stay in the server log.                    *
*****************************************************************************
*/
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express only treats a middleware as error handler with four parameters.
function handleRequestError(error: unknown, _req: Request, res: Response, _next: NextFunction): void
{
  console.error('Anfragefehler:', error);

  const info = getErrorInfo(error);

  if (info?.type === ENTITY_TOO_LARGE)
  {
    sendJsonError(res, 413, 'payload_too_large');
    return;
  }

  if (info && info.status >= 400 && info.status < 500)
  {
    sendJsonError(res, 400, 'invalid_request');
    return;
  }

  sendJsonError(res, 500, 'internal_error');
}

app.use(handleRequestError);

app.listen(PORT, () => console.log(`pAIn-t Backend läuft auf http://localhost:${PORT}`));
