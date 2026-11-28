// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWordPicker } from './useWordPicker';

const API_WORDS = ['Apfel', 'Birne', 'Kirsche', 'Dattel', 'Feige'];

function stubWordApi(response: () => Promise<Response>): ReturnType<typeof vi.fn>
{
  const fetchMock = vi.fn(response);

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

beforeEach(() =>
{
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() =>
{
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useWordPicker', () =>
{
  it('offers the five words from the word API', async () =>
  {
    stubWordApi(async () => Response.json(API_WORDS));

    const { result } = renderHook(() => useWordPicker());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.words).toEqual(API_WORDS);
    expect(result.current.error).toBeNull();
  });

  it('trims the words returned by the API', async () =>
  {
    stubWordApi(async () => Response.json(['  Apfel ', 'Birne', 'Kirsche', 'Dattel', 'Feige ']));

    const { result } = renderHook(() => useWordPicker());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.words).toEqual(API_WORDS);
  });

  it.each([
    ['a failed HTTP response', async () => new Response('', { status: 503 })],
    ['a network error', async () =>
    {
      throw new TypeError('Failed to fetch');
    }],
    ['a list with four words', async () => Response.json(API_WORDS.slice(0, 4))],
    ['a list with an empty word', async () => Response.json(['Apfel', ' ', 'Birne', 'Kirsche', 'Dattel'])],
    ['a list with a case-insensitive duplicate', async () => Response.json(['Apfel', 'APFEL', 'Birne', 'Kirsche', 'Dattel'])],
  ])('falls back to a local word set for %s', async (_label, response) =>
  {
    stubWordApi(response);

    const { result } = renderHook(() => useWordPicker());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.words).toHaveLength(5);
    expect(new Set(result.current.words).size).toBe(5);
    expect(result.current.words).not.toEqual(API_WORDS);
    expect(result.current.error).toBe('Wort-API nicht erreichbar: Ersatzwörter geladen.');
  });

  it('requests a new list when reload is called', async () =>
  {
    const fetchMock = stubWordApi(async () => Response.json(API_WORDS));

    const { result } = renderHook(() => useWordPicker());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const nextWords = ['Anker', 'Brille', 'Mond', 'Stern', 'Tasse'];

    fetchMock.mockImplementationOnce(async () => Response.json(nextWords));

    act(() => result.current.reload());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.error).toBeNull();

    await waitFor(() => expect(result.current.words).toEqual(nextWords));

    expect(result.current.isLoading).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('uses a different fallback set when a reload fails again', async () =>
  {
    stubWordApi(async () => Response.json(API_WORDS.slice(0, 2)));

    const { result } = renderHook(() => useWordPicker());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const firstFallback = result.current.words;

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.words).toHaveLength(5);
    expect(result.current.words).not.toEqual(firstFallback);
    expect(result.current.error).toBe('Wort-API nicht erreichbar: Ersatzwörter geladen.');
  });
});
