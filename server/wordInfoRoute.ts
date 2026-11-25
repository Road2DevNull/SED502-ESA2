import type { Request, Response } from 'express';

import { isRecord } from './validation.ts';
import type { ErrorResponse, WordInfo } from './types.ts';

// Source: German Wiktionary (CC BY-SA 4.0) via the MediaWiki action API. Wiktionary requires a descriptive User-Agent.
const WIKTIONARY_API_URL = 'https://de.wiktionary.org/w/api.php';
const USER_AGENT = 'pAIn-t/1.0 (student project; https://github.com/Road2DevNull/SED502-ESA2)';
const UPSTREAM_TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const MAX_WORD_LENGTH = 40;
const MAX_TEXT_LENGTH = 300;
const WORD_PATTERN = /^[A-Za-zÄÖÜäöüß]+$/;

// Level-2 headers such as "== Haus (Deutsch) ==". Level-3 and level-4 headers start with "===" and "====".
const GERMAN_SECTION_PATTERN = /^== .+ \(Deutsch\) ==$/;
const LEVEL_2_HEADER_PATTERN = /^== (?!=)/;
const WORD_TYPE_PATTERN = /^=== (?!=)(.+) ===$/;
const BULLET_PATTERN = /^\[[^\]]+\] (.+)$/;
const QUOTE_EDGE_PATTERN = /^[„"\s]+|[“"\s]+$/g;

const INVALID_WORD_MESSAGE = 'Das Wort darf nur Buchstaben enthalten (maximal 40 Zeichen).';
const NOT_FOUND_MESSAGE = 'Zu diesem Wort gibt es keinen Eintrag.';
const UPSTREAM_ERROR_MESSAGE = 'Die Wortinfo ist gerade nicht verfügbar.';

type CacheEntry<Value> =
{
  value: Value;
  expiresAt: number;
};

export type TtlCache<Value> =
{
  get: (key: string) => Value | undefined;
  set: (key: string, value: Value) => void;
};

/*
*****************************************************************************
*                             createTtlCache                                *
* ------------------------------------------------------------------------- *
* Creates an in-memory cache whose entries expire after the given time.     *
* Returns: A cache object so the route can reuse answers for repeated words.*
*****************************************************************************
*/
export function createTtlCache<Value>(
  ttlMs: number,
  maxEntries: number,
  now: () => number = Date.now,
): TtlCache<Value>
{
  const entries = new Map<string, CacheEntry<Value>>();

  return {
    get(key: string): Value | undefined
    {
      const entry = entries.get(key);

      if (!entry) return undefined;

      if (entry.expiresAt <= now())
      {
        entries.delete(key);
        return undefined;
      }

      return entry.value;
    },
    set(key: string, value: Value): void
    {
      // Map keeps insertion order, so the first key is the oldest entry.
      if (!entries.has(key) && entries.size >= maxEntries)
      {
        const oldestKey = entries.keys().next().value;

        if (oldestKey !== undefined) entries.delete(oldestKey);
      }

      entries.set(key, { value, expiresAt: now() + ttlMs });
    },
  };
}

const wordInfoCache = createTtlCache<WordInfo>(CACHE_TTL_MS, CACHE_MAX_ENTRIES);

/*
*****************************************************************************
*                               isValidWord                                 *
* ------------------------------------------------------------------------- *
* Checks that a word contains only German letters and stays within the      *
* length limit, so it can be sent to the dictionary safely.                 *
* Returns: True when the word is accepted, otherwise false.                 *
*****************************************************************************
*/
export function isValidWord(word: string): boolean
{
  return word.length <= MAX_WORD_LENGTH && WORD_PATTERN.test(word);
}

/*
*****************************************************************************
*                              firstBulletAfter                             *
* ------------------------------------------------------------------------- *
* Finds the first bullet line after a label such as "Bedeutungen:".         *
* Returns: The bullet text without its number, or null when the label has   *
* no bullet before the next header or label.                                *
*****************************************************************************
*/
function firstBulletAfter(lines: string[], labelIndex: number): string | null
{
  for (const line of lines.slice(labelIndex + 1))
  {
    if (line.startsWith('=') || line.endsWith(':')) return null;

    const match = BULLET_PATTERN.exec(line);

    if (match) return match[1];
  }

  return null;
}

/*
*****************************************************************************
*                               truncateText                                *
* ------------------------------------------------------------------------- *
* Shortens a text to the maximum length so responses stay small.            *
* Returns: The original text or a shortened text ending with an ellipsis.   *
*****************************************************************************
*/
function truncateText(text: string): string
{
  if (text.length <= MAX_TEXT_LENGTH) return text;

  return `${text.slice(0, MAX_TEXT_LENGTH - 1)}…`;
}

/*
*****************************************************************************
*                               parseWordInfo                               *
* ------------------------------------------------------------------------- *
* Maps the plain-text German entry of a word to the typed word information. *
* Returns: The word information, or null when the entry has no German       *
* section or no usable definition.                                          *
*****************************************************************************
*/
export function parseWordInfo(word: string, extract: string): WordInfo | null
{
  const lines = extract.split('\n').map((line) => line.trim());
  const sectionStart = lines.findIndex((line) => GERMAN_SECTION_PATTERN.test(line));

  if (sectionStart === -1) return null;

  const sectionEnd = lines.findIndex((line, index) => index > sectionStart && LEVEL_2_HEADER_PATTERN.test(line));
  const sectionLines = lines.slice(sectionStart + 1, sectionEnd === -1 ? undefined : sectionEnd);

  const typeLine = sectionLines.map((line) => WORD_TYPE_PATTERN.exec(line)).find((match) => match !== null);
  const meaningIndex = sectionLines.indexOf('Bedeutungen:');
  const exampleIndex = sectionLines.indexOf('Beispiele:');

  if (!typeLine || meaningIndex === -1) return null;

  const definition = firstBulletAfter(sectionLines, meaningIndex);

  if (!definition) return null;

  const rawExample = exampleIndex === -1 ? null : firstBulletAfter(sectionLines, exampleIndex);
  const example = rawExample ? truncateText(rawExample.replace(QUOTE_EDGE_PATTERN, '')) : null;

  return {
    word,
    type: typeLine[1].split(',')[0].trim(),
    definition: truncateText(definition),
    example,
  };
}

/*
*****************************************************************************
*                              readExtractText                              *
* ------------------------------------------------------------------------- *
* Reads the plain-text extract of the first page from the upstream answer.  *
* Returns: The extract, or null when Wiktionary has no page for the word.   *
* Throws when the answer does not have the expected shape.                  *
*****************************************************************************
*/
function readExtractText(data: unknown): string | null
{
  if (!isRecord(data) || !isRecord(data.query) || !Array.isArray(data.query.pages))
  {
    throw new Error('Unexpected Wiktionary response shape');
  }

  const page: unknown = data.query.pages[0];

  if (!isRecord(page)) throw new Error('Missing Wiktionary page');

  return typeof page.extract === 'string' ? page.extract : null;
}

/*
*****************************************************************************
*                             requestWordInfo                               *
* ------------------------------------------------------------------------- *
* Asks German Wiktionary for the entry of a word and maps it to WordInfo.   *
* Returns: The word information, or null when no entry exists. Throws when  *
* the upstream request fails or times out.                                  *
*****************************************************************************
*/
async function requestWordInfo(word: string): Promise<WordInfo | null>
{
  const params = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    redirects: '1',
    titles: word,
    format: 'json',
    formatversion: '2',
  });

  const response = await fetch(`${WIKTIONARY_API_URL}?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`Wiktionary HTTP ${response.status}`);

  const extract = readExtractText(await response.json());

  if (extract === null) return null;

  return parseWordInfo(word, extract);
}

/*
*****************************************************************************
*                            handleGetWordInfo                              *
* ------------------------------------------------------------------------- *
* Answers GET /api/word-info with the cached or freshly loaded word info.   *
* Returns: Nothing because the function sends the response as a side effect.*
*****************************************************************************
*/
export async function handleGetWordInfo(
  request: Request,
  response: Response<WordInfo | ErrorResponse>,
): Promise<void>
{
  const word = request.query.word;

  if (typeof word !== 'string' || !isValidWord(word))
  {
    response.status(400).json({ error: INVALID_WORD_MESSAGE });
    return;
  }

  const cached = wordInfoCache.get(word);

  if (cached)
  {
    response.status(200).json(cached);
    return;
  }

  try
  {
    const info = await requestWordInfo(word);

    if (!info)
    {
      response.status(404).json({ error: NOT_FOUND_MESSAGE });
      return;
    }

    wordInfoCache.set(word, info);
    response.status(200).json(info);
  }
  catch (error: unknown)
  {
    console.error('Word info request failed:', error instanceof Error ? error.message : 'unbekannter Fehler');
    response.status(502).json({ error: UPSTREAM_ERROR_MESSAGE });
  }
}
