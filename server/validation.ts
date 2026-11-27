import type { CoachGrade, GuessRequest } from './types.ts';

const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export type ImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export type ValidDrawing =
{
  isValid: true;
  mimeType: ImageMimeType;
  data: string;
};

export type InvalidDrawing =
{
  isValid: false;
  error: string;
};

export type DrawingValidation = ValidDrawing | InvalidDrawing;

// Decoded size limit for the drawing; the JSON body limit in index.ts leaves room for base64 overhead.
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const DATA_URL_PATTERN = /^data:(image\/[a-z]+);base64,((?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?)$/;

const MIN_COACH_GRADE = 1;
const MAX_COACH_GRADE = 6;

const MISSING_DRAWING_MESSAGE = 'Die Anfrage braucht das Feld "drawing" mit der Zeichnung.';
const INVALID_DRAWING_MESSAGE = 'Die Zeichnung muss ein PNG, JPEG oder WebP als Base64-Data-URL sein.';
const TOO_LARGE_DRAWING_MESSAGE = 'Die Zeichnung ist zu groß (maximal 2 MB).';

/*
*****************************************************************************
*                             validateGuessBody                             *
* ------------------------------------------------------------------------- *
* Checks the request body of POST /api/guess before it reaches Gemini.      *
* Returns: A valid drawing with its MIME type and base64 data, or an        *
* invalid result with a German message that is safe to send to the client.  *
*****************************************************************************
*/
export function validateGuessBody(body: unknown): DrawingValidation
{
  if (!isGuessRequest(body))
  {
    return { isValid: false, error: MISSING_DRAWING_MESSAGE };
  }

  const match = DATA_URL_PATTERN.exec(body.drawing);

  if (!match)
  {
    return { isValid: false, error: INVALID_DRAWING_MESSAGE };
  }

  const [, mimeType, data] = match;

  if (!isImageMimeType(mimeType) || data.length === 0)
  {
    return { isValid: false, error: INVALID_DRAWING_MESSAGE };
  }

  if (Buffer.byteLength(data, 'base64') > MAX_IMAGE_BYTES)
  {
    return { isValid: false, error: TOO_LARGE_DRAWING_MESSAGE };
  }

  return { isValid: true, mimeType, data };
}

/*
*****************************************************************************
*                            validateCoachBody                              *
* ------------------------------------------------------------------------- *
* Checks the request body of POST /api/coach; the coach takes the same      *
* drawing as the guess endpoint.                                            *
* Returns: The same result as validateGuessBody.                            *
*****************************************************************************
*/
export function validateCoachBody(body: unknown): DrawingValidation
{
  return validateGuessBody(body);
}

/*
*****************************************************************************
*                              parseCoachGrade                              *
* ------------------------------------------------------------------------- *
* Parses the coach's JSON text and rejects anything outside the schema.     *
* Returns: The grade with strengths and tips, or null when the text is not  *
* JSON, the grade is not an integer from 1 to 6, or the fields are invalid. *
*****************************************************************************
*/
export function parseCoachGrade(text: string): CoachGrade | null
{
  let parsed: unknown;

  try
  {
    parsed = JSON.parse(text);
  }
  catch
  {
    return null;
  }

  if (!isRecord(parsed)) return null;

  const { grade, strengths, tips } = parsed;

  if (typeof grade !== 'number' || !Number.isInteger(grade) || grade < MIN_COACH_GRADE || grade > MAX_COACH_GRADE) return null;
  if (typeof strengths !== 'string') return null;
  if (!Array.isArray(tips) || !tips.every((tip) => typeof tip === 'string' && tip.trim().length > 0)) return null;

  return { grade, strengths, tips };
}

/*
*****************************************************************************
*                                isRecord                                   *
* ------------------------------------------------------------------------- *
* Tells whether an unknown value is a plain object that can hold fields.    *
* Returns: True for plain objects so their properties can be read safely.   *
*****************************************************************************
*/
export function isRecord(value: unknown): value is Record<string, unknown>
{
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*
*****************************************************************************
*                              isGuessRequest                               *
* ------------------------------------------------------------------------- *
* Checks that the body has a string field named drawing.                    *
* Returns: True when the body has the expected shape, so its drawing can be *
* read as a string.                                                         *
*****************************************************************************
*/
function isGuessRequest(body: unknown): body is GuessRequest
{
  return isRecord(body) && typeof body.drawing === 'string';
}

/*
*****************************************************************************
*                              isImageMimeType                              *
* ------------------------------------------------------------------------- *
* Checks whether a value is one of the image types the app accepts.         *
* Returns: True for PNG, JPEG and WebP so the value can be used as a type.  *
*****************************************************************************
*/
function isImageMimeType(value: unknown): value is ImageMimeType
{
  return ALLOWED_IMAGE_MIME_TYPES.some((allowed) => allowed === value);
}
