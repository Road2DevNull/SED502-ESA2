// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Round } from '../types';
import { useRounds } from './useRounds';

const ROUND: Round =
{
  word: 'Giraffe',
  startedAt: '2026-11-24T14:00:00.000Z',
  solved: true,
  guesses: [{ guess: 'Giraffe', explanation: '' }],
};

/*
*****************************************************************************
*                               mockResponse                                *
* ------------------------------------------------------------------------- *
* Builds a minimal fetch response for the tests.                            *
* Returns: A response-like object with the given status and JSON body.      *
*****************************************************************************
*/
function mockResponse(body: unknown, ok = true): Response
{
  return { ok, status: ok ? 200 : 500, json: async () => body } as Response;
}

afterEach(() =>
{
  cleanup();
  vi.unstubAllGlobals();
});

describe('useRounds', () =>
{
  it('starts loading and then reports success with the rounds', async () =>
  {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse([ROUND])));

    const { result } = renderHook(() => useRounds());

    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.rounds).toEqual([ROUND]);
    expect(result.current.error).toBeNull();
  });

  it('reports an error when the server is not reachable', async () =>
  {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.status).toBe('error'));

    expect(result.current.rounds).toEqual([]);
    expect(result.current.error).not.toBeNull();
  });

  it('reports an error for a non-ok response', async () =>
  {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse({ error: 'x' }, false)));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('reports an error for a malformed response', async () =>
  {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse([{ word: 1 }])));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('saves a round and appends it to the list', async () =>
  {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(mockResponse([]))
      .mockResolvedValueOnce(mockResponse(ROUND));

    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.status).toBe('success'));

    let isSaved = false;

    await act(async () =>
    {
      isSaved = await result.current.saveRound(ROUND);
    });

    expect(isSaved).toBe(true);
    expect(result.current.rounds).toEqual([ROUND]);
    expect(fetchMock).toHaveBeenLastCalledWith('/api/rounds', expect.objectContaining({ method: 'POST' }));
  });

  it('returns false and sets an error when saving fails', async () =>
  {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(mockResponse([]))
      .mockResolvedValueOnce(mockResponse({ error: 'x' }, false));

    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.status).toBe('success'));

    let isSaved = true;

    await act(async () =>
    {
      isSaved = await result.current.saveRound(ROUND);
    });

    expect(isSaved).toBe(false);
    expect(result.current.rounds).toEqual([]);
    expect(result.current.error).not.toBeNull();
  });
});
