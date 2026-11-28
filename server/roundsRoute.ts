import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Request, Response } from 'express';

import { sendJsonError } from './gemini.ts';
import type { RoundGuess, RoundInput } from './types.ts';
import { isRecord, parseRoundInput } from './validation.ts';

export type RoundRecord = {
  id: string;
  word: string;
  startedAt: string | null;
  finishedAt: string;
  solved: boolean;
  guesses: RoundGuess[];
  hasImage: boolean;
};

const STORE_DIR = fileURLToPath(new URL('../data/', import.meta.url));
const ROUNDS_DIR = path.join(STORE_DIR, 'rounds');
const IMAGES_DIR = path.join(STORE_DIR, 'images');
const ID_PATTERN = /^[a-f0-9-]{36}$/;
const JSON_SUFFIX = '.json';
const IMAGE_SUFFIX = '.jpg';
const DATA_URL_PREFIX = /^data:image\/jpeg;base64,/;

/*
*****************************************************************************
*                               isRoundRecord                               *
* ------------------------------------------------------------------------- *
* Checks whether a parsed file has the fields that the history list needs.  *
* Returns: True or false so the file content can be narrowed.               *
*****************************************************************************
*/
function isRoundRecord(value: unknown): value is RoundRecord
{
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.word === 'string'
    && typeof value.finishedAt === 'string'
    && Array.isArray(value.guesses);
}

/*
*****************************************************************************
*                               readRoundFile                               *
* ------------------------------------------------------------------------- *
* Reads one stored round. Broken files are skipped so one bad file does not *
* hide the whole history.                                                   *
* Returns: The stored round or null when the file cannot be used.           *
*****************************************************************************
*/
async function readRoundFile(name: string): Promise<RoundRecord | null>
{
  try
  {
    const parsed: unknown = JSON.parse(await readFile(path.join(ROUNDS_DIR, name), 'utf8'));

    return isRoundRecord(parsed) ? parsed : null;
  }
  catch
  {
    return null;
  }
}

/*
*****************************************************************************
*                                 getRounds                                 *
* ------------------------------------------------------------------------- *
* Handles GET /api/rounds and returns the stored rounds, newest first.      *
* Returns: Nothing because the result is sent through the response object.  *
*****************************************************************************
*/
export async function getRounds(_req: Request, res: Response): Promise<void>
{
  try
  {
    await mkdir(ROUNDS_DIR, { recursive: true });

    const names = (await readdir(ROUNDS_DIR)).filter(
      (name) => name.endsWith(JSON_SUFFIX) && ID_PATTERN.test(name.slice(0, -JSON_SUFFIX.length)),
    );
    const records = await Promise.all(names.map(readRoundFile));
    const rounds = records
      .filter((record): record is RoundRecord => record !== null)
      .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

    res.json(rounds);
  }
  catch (error)
  {
    console.error('Verlauf lesen:', error);
    sendJsonError(res, 500, 'read_failed');
  }
}

/*
*****************************************************************************
*                              getRoundImage                                *
* ------------------------------------------------------------------------- *
* Handles GET /api/rounds/:id/image and sends the stored JPEG.              *
* Returns: Nothing because the result is sent through the response object.  *
*****************************************************************************
*/
export async function getRoundImage(req: Request, res: Response): Promise<void>
{
  const id = req.params.id;

  if (typeof id !== 'string' || !ID_PATTERN.test(id))
  {
    sendJsonError(res, 400, 'invalid_request');
    return;
  }

  const file = path.join(IMAGES_DIR, `${id}${IMAGE_SUFFIX}`);

  try
  {
    await stat(file);
    res.type('jpeg').sendFile(file);
  }
  catch
  {
    sendJsonError(res, 404, 'not_found');
  }
}

/*
*****************************************************************************
*                              buildRecord                                  *
* ------------------------------------------------------------------------- *
* Creates the stored record for a finished round.                           *
* Returns: The record that is written to the rounds folder.                 *
*****************************************************************************
*/
function buildRecord(id: string, input: RoundInput): RoundRecord
{
  return {
    id,
    word: input.word,
    startedAt: input.startedAt,
    finishedAt: new Date().toISOString(),
    solved: input.solved,
    guesses: input.guesses,
    hasImage: input.image !== null,
  };
}

/*
*****************************************************************************
*                                postRound                                  *
* ------------------------------------------------------------------------- *
* Handles POST /api/rounds. The image is written before the record, and the *
* record is renamed into place, so an incomplete round is never listed.     *
* Returns: Nothing because the result is sent through the response object.  *
*****************************************************************************
*/
export async function postRound(req: Request, res: Response): Promise<void>
{
  const input = parseRoundInput(req.body);

  if (!input)
  {
    sendJsonError(res, 400, 'invalid_request');
    return;
  }

  const id = randomUUID();

  try
  {
    await mkdir(ROUNDS_DIR, { recursive: true });
    await mkdir(IMAGES_DIR, { recursive: true });

    if (input.image !== null)
    {
      const imageData = input.image.replace(DATA_URL_PREFIX, '');

      await writeFile(path.join(IMAGES_DIR, `${id}${IMAGE_SUFFIX}`), Buffer.from(imageData, 'base64'), { flag: 'wx' });
    }

    const target = path.join(ROUNDS_DIR, `${id}${JSON_SUFFIX}`);
    const temporary = `${target}.tmp`;

    await writeFile(temporary, JSON.stringify(buildRecord(id, input), null, 2), { flag: 'wx' });
    await rename(temporary, target);
    res.status(201).json({ id });
  }
  catch (error)
  {
    console.error('Verlauf speichern:', error);
    sendJsonError(res, 500, 'save_failed');
  }
}
