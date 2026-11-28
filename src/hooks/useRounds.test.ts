// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorMessageFor } from '../errorMessages';
import { useRounds } from './useRounds';

const validRound = {
  id: 'round-1',
  word: 'Giraffe',
  finishedAt: '2025-01-01T10:00:00.000Z',
  solved: true,
  hasImage: false,
  guesses: [{ guess: 'Pferd' }, { guess: 'Giraffe' }],
};

function stubRoundsResponse(response: Response): ReturnType<typeof vi.fn>
{
  const fetchMock = vi.fn(async () => response);

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

afterEach(() =>
{
  vi.unstubAllGlobals();
});

describe('useRounds', () =>
{
  it('starts loading and then returns the stored rounds', async () =>
  {
    const fetchMock = stubRoundsResponse(Response.json([validRound]));

    const { result } = renderHook(() => useRounds());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.rounds).toEqual([]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.rounds).toEqual([validRound]);
    expect(result.current.error).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('/api/rounds', expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('maps a failed response to the message of its error code', async () =>
  {
    stubRoundsResponse(Response.json({ error: 'internal_error' }, { status: 500 }));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.rounds).toEqual([]);
    expect(result.current.error).toBe(errorMessageFor('internal_error'));
  });

  it('reports a network failure as an unreachable server', async () =>
  {
    vi.stubGlobal('fetch', vi.fn(async () =>
    {
      throw new TypeError('Failed to fetch');
    }));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe(errorMessageFor('network'));
  });

  it.each([
    ['a non-array body', { rounds: [validRound] }],
    ['a round without an id', [{ ...validRound, id: undefined }]],
    ['a guess without text', [{ ...validRound, guesses: [{ guess: 7 }] }]],
  ])('rejects %s as an invalid stream', async (_label, body) =>
  {
    stubRoundsResponse(Response.json(body));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.rounds).toEqual([]);
    expect(result.current.error).toBe(errorMessageFor('invalid_stream'));
  });

  it('accepts an empty history without an error', async () =>
  {
    stubRoundsResponse(Response.json([]));

    const { result } = renderHook(() => useRounds());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.rounds).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});
