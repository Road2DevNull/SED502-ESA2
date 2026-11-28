/*
*****************************************************************************
*                                 isRecord                                  *
* ------------------------------------------------------------------------- *
* Checks whether an unknown value is a non-null object.                     *
* Returns: True or false so callers can safely read properties after        *
* narrowing.                                                                *
*****************************************************************************
*/
export function isRecord(value: unknown): value is Record<string, unknown>
{
  return typeof value === 'object' && value !== null;
}

/*
*****************************************************************************
*                                ApiFailure                                 *
* ------------------------------------------------------------------------- *
* Error that carries the machine-readable code of a failed API call.        *
* Returns: An error instance whose code selects the message shown to the    *
* user.                                                                     *
*****************************************************************************
*/
export class ApiFailure extends Error
{
  readonly code: string;

  constructor(code: string)
  {
    super(code);
    this.name = 'ApiFailure';
    this.code = code;
  }
}

/*
*****************************************************************************
*                               readErrorCode                               *
* ------------------------------------------------------------------------- *
* Reads the error code of a failed API response.                            *
* Returns: The server error code, or upstream_error when the body has none. *
*****************************************************************************
*/
export async function readErrorCode(response: Response): Promise<string>
{
  const data: unknown = await response.json().catch(() => null);

  if (isRecord(data) && typeof data.error === 'string') return data.error;

  return 'upstream_error';
}

/*
*****************************************************************************
*                                failureCode                                *
* ------------------------------------------------------------------------- *
* Extracts the error code of any thrown value.                              *
* Returns: The code of an ApiFailure, otherwise unknown.                    *
*****************************************************************************
*/
export function failureCode(error: unknown): string
{
  return error instanceof ApiFailure ? error.code : 'unknown';
}
