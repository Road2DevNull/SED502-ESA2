import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Request, Response } from 'express';

import { isRecord } from './validation.ts';
import type { ErrorResponse, StoredGuess, StoredRound } from './types.ts';

const DATA_DIRECTORY = path.resolve(process.cwd(), 'data');
const ROUNDS_FILE = path.join(DATA_DIRECTORY, 'rounds.json');
const MAX_STORED_ROUNDS = 200;
const MAX_GUESSES_PER_ROUND = 30;
const MAX_TEXT_LENGTH = 500;
const FEEDBACK_VALUES: readonly string[] = ['close', 'wrong', 'accepted'];

const INVALID_ROUND_MESSAGE = 'Die Runde ist ungültig.';
const STORAGE_ERROR_MESSAGE = 'Der Verlauf konnte nicht gespeichert werden.';

// Serializes writes so concurrent POSTs cannot overwrite each other.
let writeQueue: Promise<unknown> = Promise.resolve();

/*
*****************************************************************************
*                               isShortText                                 *
* ------------------------------------------------------------------------- *
* Checks for a non-empty string within the length limit.                    *
* Returns: True when the value is a usable short string.                    *
*****************************************************************************
*/
function isShortText(value: unknown): value is string
{
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_TEXT_LENGTH;
}

/*
*****************************************************************************
*                               isFeedback                                  *
* ------------------------------------------------------------------------- *
* Checks whether a value is one of the known feedback values.               *
* Returns: True so the value can be used as feedback.                       *
*****************************************************************************
*/
function isFeedback(value: unknown): value is NonNullable<StoredGuess['feedback']>
{
  return typeof value === 'string' && FEEDBACK_VALUES.includes(value);
}

/*
*****************************************************************************
*                               parseGuess                                  *
* ------------------------------------------------------------------------- *
* Validates one guess of a round.                                           *
* Returns: The cleaned guess, or null when the value is invalid.            *
*****************************************************************************
*/
function parseGuess(value: unknown): StoredGuess | null
{
  if (!isRecord(value) || !isShortText(value.guess)) return null;

  const explanation = value.explanation ?? '';

  if (typeof explanation !== 'string' || explanation.length > MAX_TEXT_LENGTH) return null;

  if (value.feedback === undefined) return { guess: value.guess, explanation };

  if (!isFeedback(value.feedback)) return null;

  return { guess: value.guess, explanation, feedback: value.feedback };
}

/*
*****************************************************************************
*                               parseRound                                  *
* ------------------------------------------------------------------------- *
* Validates a request body or stored entry as a round.                      *
* Returns: The cleaned round, or null when the value is invalid.            *
*****************************************************************************
*/
export function parseRound(value: unknown): StoredRound | null
{
  if (!isRecord(value)) return null;
  if (!isShortText(value.word) || !isShortText(value.startedAt)) return null;
  if (typeof value.solved !== 'boolean' || !Array.isArray(value.guesses)) return null;
  if (value.guesses.length > MAX_GUESSES_PER_ROUND) return null;

  const guesses: StoredGuess[] = [];

  for (const item of value.guesses)
  {
    const guess = parseGuess(item);

    if (!guess) return null;

    guesses.push(guess);
  }

  return {
    word: value.word,
    startedAt: value.startedAt,
    solved: value.solved,
    guesses,
  };
}

/*
*****************************************************************************
*                               readRounds                                  *
* ------------------------------------------------------------------------- *
* Reads the stored rounds from the JSON file.                               *
* Returns: The valid stored rounds, or an empty list when no file exists.   *
*****************************************************************************
*/
async function readRounds(): Promise<StoredRound[]>
{
  let content: string;

  try
  {
    content = await readFile(ROUNDS_FILE, 'utf8');
  }
  catch (error: unknown)
  {
    if (isRecord(error) && error.code === 'ENOENT') return [];

    throw error;
  }

  const data: unknown = JSON.parse(content);

  if (!Array.isArray(data)) return [];

  return data.map(parseRound).filter((round): round is StoredRound => round !== null);
}

/*
*****************************************************************************
*                               writeRounds                                 *
* ------------------------------------------------------------------------- *
* Writes the rounds atomically through a temporary file.                    *
* Returns: Nothing because the function writes the file as a side effect.   *
*****************************************************************************
*/
async function writeRounds(rounds: StoredRound[]): Promise<void>
{
  const temporaryFile = `${ROUNDS_FILE}.tmp`;

  await mkdir(DATA_DIRECTORY, { recursive: true });
  await writeFile(temporaryFile, JSON.stringify(rounds, null, 2), 'utf8');
  await rename(temporaryFile, ROUNDS_FILE);
}

/*
*****************************************************************************
*                              handleGetRounds                              *
* ------------------------------------------------------------------------- *
* Answers GET /api/rounds with all stored rounds.                           *
* Returns: Nothing because the function sends the response as a side effect.*
*****************************************************************************
*/
export async function handleGetRounds(
  _request: Request,
  response: Response<StoredRound[] | ErrorResponse>,
): Promise<void>
{
  try
  {
    response.status(200).json(await readRounds());
  }
  catch (error: unknown)
  {
    console.error('Reading rounds failed:', error instanceof Error ? error.message : 'unbekannter Fehler');
    response.status(500).json({ error: STORAGE_ERROR_MESSAGE });
  }
}

/*
*****************************************************************************
*                              handlePostRound                              *
* ------------------------------------------------------------------------- *
* Answers POST /api/rounds by validating and storing one round.             *
* Returns: Nothing because the function sends the response as a side effect.*
*****************************************************************************
*/
export async function handlePostRound(
  request: Request,
  response: Response<StoredRound | ErrorResponse>,
): Promise<void>
{
  const round = parseRound(request.body);

  if (!round)
  {
    response.status(400).json({ error: INVALID_ROUND_MESSAGE });
    return;
  }

  const job = writeQueue.then(async () =>
  {
    const rounds = await readRounds();

    await writeRounds([...rounds, round].slice(-MAX_STORED_ROUNDS));
  });

  writeQueue = job.catch(() => undefined);

  try
  {
    await job;
    response.status(201).json(round);
  }
  catch (error: unknown)
  {
    console.error('Storing round failed:', error instanceof Error ? error.message : 'unbekannter Fehler');
    response.status(500).json({ error: STORAGE_ERROR_MESSAGE });
  }
}
