import { describe, expect, it } from 'vitest';

import { errorMessageFor, HttpStatusError } from './errorMessages';

const FALLBACK = 'Fallback';

describe('errorMessageFor', () =>
{
  it('maps a known HTTP status to its German message', () =>
  {
    expect(errorMessageFor(new HttpStatusError(502), FALLBACK)).toBe(
      'Ein externer Dienst ist gerade nicht erreichbar. Bitte versuche es erneut.',
    );
  });

  it('uses the fallback for an HTTP status without a message', () =>
  {
    expect(errorMessageFor(new HttpStatusError(418), FALLBACK)).toBe(FALLBACK);
  });

  it('uses the fallback for errors that are not HTTP errors', () =>
  {
    expect(errorMessageFor(new TypeError('network down'), FALLBACK)).toBe(FALLBACK);
  });
});
