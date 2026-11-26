const ERROR_MESSAGES: Record<number, string> = {
  400: 'Die Eingabe ist ungültig. Bitte prüfe sie und versuche es erneut.',
  404: 'Zu diesem Wort gibt es keinen Eintrag.',
  500: 'Auf dem Server ist ein Fehler aufgetreten. Bitte versuche es später erneut.',
  502: 'Ein externer Dienst ist gerade nicht erreichbar. Bitte versuche es erneut.',
};

export class HttpStatusError extends Error
{
  readonly status: number;

  constructor(status: number)
  {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

/*
*****************************************************************************
*                             errorMessageFor                               *
* ------------------------------------------------------------------------- *
* Turns a thrown error into a German message for the player.                *
* Returns: The message for the HTTP status of the error, or the fallback    *
* for any other error or an unmapped status.                                *
*****************************************************************************
*/
export function errorMessageFor(error: unknown, fallback: string): string
{
  if (error instanceof HttpStatusError) return ERROR_MESSAGES[error.status] ?? fallback;

  return fallback;
}
