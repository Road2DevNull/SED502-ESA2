// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { WordInfo } from '../types';
import { useWordInfo } from './useWordInfo';

const INFO: WordInfo =
{
  word: 'Schlüssel',
  type: 'Substantiv',
  definition: 'Gegenstand zum Schließen und Öffnen eines Schlosses',
  example: null,
};

/*
*****************************************************************************
*                               mockResponse                                *
* ------------------------------------------------------------------------- *
* Builds a minimal fetch response for the tests.                            *
* Returns: A response-like object with the given status and JSON body.      *
*****************************************************************************
*/
function mockResponse(body: unknown, status = 200): Response
{
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

afterEach(() =>
{
  cleanup();
  vi.unstubAllGlobals();
});

describe('useWordInfo', () =>
{
  it('requests the encoded word and reports success with the info', async () =>
  {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(INFO));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useWordInfo('Schlüssel'));

    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.info).toEqual(INFO);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/word-info?word=Schl%C3%BCssel');
  });

  it('reports an error and loads the info again after a retry', async () =>
  {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(mockResponse({ error: 'Nicht verfügbar.' }, 502))
      .mockResolvedValueOnce(mockResponse(INFO));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useWordInfo('Schlüssel'));

    await waitFor(() => expect(result.current.status).toBe('error'));

    expect(result.current.info).toBeNull();
    expect(result.current.error).not.toBeNull();

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.info).toEqual(INFO);
  });

  it('reports a missing entry with a not-found message', async () =>
  {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse({ error: 'Kein Eintrag.' }, 404)));

    const { result } = renderHook(() => useWordInfo('Xyzzy'));

    await waitFor(() => expect(result.current.status).toBe('error'));

    expect(result.current.info).toBeNull();
    expect(result.current.error).toBe('Zu diesem Wort gibt es keinen Eintrag.');
  });
});
