const HTTP_ERROR_MESSAGES: Record<number, string> = {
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

const ERROR_MESSAGES: Partial<Record<string, string>> =
{
  invalid_request: 'Die Anfrage war ungültig.',
  duplicate_guess: 'Gemini hat diesen Begriff schon genannt.',
  payload_too_large: 'Die Zeichnung ist zu groß.',
  rate_limited: 'Gemini ist gerade ausgelastet. Bitte warte kurz.',
  upstream_unavailable: 'Gemini ist gerade nicht erreichbar.',
  upstream_error: 'Gemini hat die Anfrage nicht verarbeitet.',
  missing_api_key: 'Der Server hat keinen Gemini-API-Schlüssel.',
  internal_error: 'Interner Serverfehler.',
  stream_incomplete: 'Die Antwort von Gemini kam unvollständig an.',
  invalid_stream: 'Die Antwort des Servers war ungültig.',
  network: 'Der Server ist nicht erreichbar.',
  save_failed: 'Speichern fehlgeschlagen.',
};

const UNKNOWN_ERROR_MESSAGE = 'Unbekannter Fehler.';

/*
*****************************************************************************
*                              errorMessageFor                              *
* ------------------------------------------------------------------------- *
* Maps an error code from the server or the client to a German message.     *
* Returns: The German message, or a generic message for unknown codes.      *
*****************************************************************************
*/
export function errorMessageFor(code: string): string;
export function errorMessageFor(error: unknown, fallback: string): string;
export function errorMessageFor(code: unknown, fallback?: string): string
{
  if (code instanceof HttpStatusError)
  {
    return HTTP_ERROR_MESSAGES[code.status] ?? fallback ?? UNKNOWN_ERROR_MESSAGE;
  }

  if (fallback !== undefined) return fallback;

  return typeof code === 'string'
    ? ERROR_MESSAGES[code] ?? UNKNOWN_ERROR_MESSAGE
    : UNKNOWN_ERROR_MESSAGE;
}
