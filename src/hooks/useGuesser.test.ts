// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useGuesser } from './useGuesser';

const DRAWING = 'data:image/png;base64,AAAA';
const DRAWING_2 = 'data:image/png;base64,BBBB';
const DRAWING_3 = 'data:image/png;base64,CCCC';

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

describe('useGuesser', () =>
{
  it('resets the image to null on newRound', () =>
  {
    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));

    expect(result.current.image).toBe(DRAWING);

    act(() => result.current.newRound());

    expect(result.current.image).toBeNull();
    expect(result.current.selectedWord).toBeNull();
    expect(result.current.guesses).toEqual([]);
    expect(result.current.status).toBe('idle');
    expect(result.current.canvasKey).toBe(1);
  });

  it('solves the round when the guess matches the word', () =>
  {
    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.addGuess('giraffe'));

    expect(result.current.status).toBe('solved');
  });

  it('sends no request before a word is chosen', () =>
  {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.handleDrawingChange(DRAWING));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the drawing as data URL to /api/guess and stores the guess', async () =>
  {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ guess: 'Katze' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));

    await waitFor(() => expect(result.current.guesses).toHaveLength(1));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/guess');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({ drawing: DRAWING });
    expect(result.current.guesses[0].guess).toBe('Katze');
    expect(result.current.status).toBe('drawing');
    expect(result.current.isBusy).toBe(false);
  });

  it('sends a drawing made before the word was chosen once the word is chosen', async () =>
  {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ guess: 'Katze' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.handleDrawingChange(DRAWING));
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => result.current.choose('Giraffe'));

    await waitFor(() => expect(result.current.guesses).toHaveLength(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('never runs requests in parallel and sends only the newest drawing afterwards', async () =>
  {
    let resolveFirst: (value: Response) => void = () => undefined;
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { resolveFirst = resolve; }))
      .mockResolvedValue(mockResponse({ guess: 'Hund' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    act(() => result.current.handleDrawingChange(DRAWING_2));
    act(() => result.current.handleDrawingChange(DRAWING_3));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.isBusy).toBe(true);

    await act(async () => resolveFirst(mockResponse({ guess: 'Katze' })));

    await waitFor(() => expect(result.current.guesses).toHaveLength(2));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({ drawing: DRAWING_3 });
    expect(result.current.guesses.map((item) => item.guess)).toEqual(['Katze', 'Hund']);
  });

  it('does not send the same drawing twice', async () =>
  {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ guess: 'Katze' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await waitFor(() => expect(result.current.isBusy).toBe(false));
    act(() => result.current.handleDrawingChange(DRAWING));
    await waitFor(() => expect(result.current.isBusy).toBe(false));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('solves the round when Gemini guesses the word and stops asking', async () =>
  {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ guess: 'Die Giraffe' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));

    await waitFor(() => expect(result.current.status).toBe('solved'));

    act(() => result.current.handleDrawingChange(DRAWING_2));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the German message of an HTTP error and retries after the next stroke', async () =>
  {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(mockResponse({ error: 'x' }, 502))
      .mockResolvedValueOnce(mockResponse({ guess: 'Katze' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));

    await waitFor(() => expect(result.current.error).toBe(
      'Ein externer Dienst ist gerade nicht erreichbar. Bitte versuche es erneut.',
    ));
    expect(result.current.guesses).toEqual([]);
    expect(result.current.isBusy).toBe(false);

    act(() => result.current.handleDrawingChange(DRAWING));

    await waitFor(() => expect(result.current.guesses).toHaveLength(1));
    expect(result.current.error).toBeNull();
  });

  it('uses a fallback message for network errors', async () =>
  {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));

    await waitFor(() => expect(result.current.error).toContain('Gemini konnte die Zeichnung'));
  });

  it('discards the answer of a running request on newRound', async () =>
  {
    let resolveFirst: (value: Response) => void = () => undefined;
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { resolveFirst = resolve; }))
      .mockResolvedValue(mockResponse({ guess: 'Hund' }));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    const signal = (fetchMock.mock.calls[0][1] as RequestInit).signal as AbortSignal;

    act(() => result.current.newRound());

    expect(signal.aborted).toBe(true);
    expect(result.current.isBusy).toBe(false);

    await act(async () => resolveFirst(mockResponse({ guess: 'Katze' })));

    expect(result.current.guesses).toEqual([]);
    expect(result.current.error).toBeNull();

    // The next round starts clean and may send the same picture again.
    act(() => result.current.choose('Haus'));
    act(() => result.current.handleDrawingChange(DRAWING));

    await waitFor(() => expect(result.current.guesses.map((item) => item.guess)).toEqual(['Hund']));
  });

  it('cancels the running request when the canvas is cleared', async () =>
  {
    const fetchMock = vi.fn().mockImplementation(() => new Promise<Response>(() => undefined));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    const signal = (fetchMock.mock.calls[0][1] as RequestInit).signal as AbortSignal;

    act(() => result.current.handleDrawingChange(null));

    expect(signal.aborted).toBe(true);
    expect(result.current.isBusy).toBe(false);
    expect(result.current.image).toBeNull();
  });
});
