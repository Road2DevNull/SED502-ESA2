// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errorMessageFor } from '../errorMessages';
import { useGuesser } from './useGuesser';

const CHECK_INTERVAL_MS = 4000;
const DRAWING = 'data:image/png;base64,AAAA';
const OTHER_DRAWING = 'data:image/png;base64,BBBB';

function ndjson(lines: object[]): Response
{
  return new Response(lines.map((line) => `${JSON.stringify(line)}\n`).join(''), {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' },
  });
}

function guessResponse(guess: string, explanation = ''): Response
{
  const lines: object[] = [{ type: 'guess', guess }];

  if (explanation) lines.push({ type: 'text', text: explanation });

  lines.push({ type: 'done' });

  return ndjson(lines);
}

function stubApi(guessResponses: Response[], roundsSaved = true): ReturnType<typeof vi.fn>
{
  const queue = [...guessResponses];
  const fetchMock = vi.fn(async (url: string) =>
  {
    if (url === '/api/guess') return queue.shift() ?? guessResponse('Unbekannt');

    if (url === '/api/rounds')
    {
      return roundsSaved ? new Response(null, { status: 201 }) : Response.json({ error: 'internal_error' }, { status: 500 });
    }

    throw new Error(`Unexpected request to ${url}`);
  });

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

function guessCalls(fetchMock: ReturnType<typeof vi.fn>): number
{
  return fetchMock.mock.calls.filter(([url]) => url === '/api/guess').length;
}

async function waitUntil(condition: () => boolean): Promise<void>
{
  for (let attempt = 0; attempt < 200 && !condition(); attempt++)
  {
    await act(async () =>
    {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

async function runCheck(): Promise<void>
{
  act(() =>
  {
    vi.advanceTimersByTime(CHECK_INTERVAL_MS);
  });
}

beforeEach(() =>
{
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
});

afterEach(() =>
{
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useGuesser', () =>
{
  it('solves the round when the guess matches the word ignoring article and case', async () =>
  {
    stubApi([guessResponse('Die giraffe', 'Treffer!')]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.isSolved);

    expect(result.current.isSolved).toBe(true);
    expect(result.current.status).toBe('🎉 Richtig geraten!');
    expect(result.current.guesses).toEqual([
      { guess: 'Die giraffe', explanation: 'Treffer!' },
    ]);
  });

  it('keeps the round open for a wrong guess and stores the player feedback', async () =>
  {
    stubApi([guessResponse('Pferd')]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Gemini rät weiter, sobald du weiterzeichnest.');

    expect(result.current.isSolved).toBe(false);
    expect(result.current.status).toBe('Gemini rät weiter, sobald du weiterzeichnest.');

    act(() => result.current.markFeedback('wrong'));

    expect(result.current.guesses[0].feedback).toBe('wrong');
    expect(result.current.status).toBe('Nicht richtig. Gemini versucht etwas anderes …');
  });

  it('does not show the same guess twice, even with different casing', async () =>
  {
    const fetchMock = stubApi([guessResponse('Pferd'), guessResponse('PFERD')]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Gemini rät weiter, sobald du weiterzeichnest.');

    act(() => result.current.markFeedback('wrong'));
    act(() => result.current.handleDrawingChange(OTHER_DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Gemini hat einen alten Begriff wiederholt. Warte auf eine neue Zeichnungsänderung oder gib Feedback.');

    expect(guessCalls(fetchMock)).toBe(2);
    expect(result.current.guesses).toHaveLength(1);
    expect(result.current.status).toBe('Gemini hat einen alten Begriff wiederholt. Warte auf eine neue Zeichnungsänderung oder gib Feedback.');
  });

  it('does not ask Gemini before a word is chosen', async () =>
  {
    const fetchMock = stubApi([]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();

    expect(guessCalls(fetchMock)).toBe(0);
  });

  it('keeps the first chosen word for the whole round', () =>
  {
    stubApi([]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.choose('Pinguin'));

    expect(result.current.selectedWord).toBe('Giraffe');
    expect(result.current.status).toBe('Zeichne los! Gemini rät nach deinem ersten Strich.');
  });

  it('reports an empty guess as no guess', async () =>
  {
    stubApi([ndjson([{ type: 'guess', guess: '   ' }, { type: 'done' }])]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Noch keine Vermutung. Zeichne weiter!');

    expect(result.current.guesses).toEqual([]);
    expect(result.current.isBusy).toBe(false);
  });

  it('shows the message of a failed guess request', async () =>
  {
    stubApi([Response.json({ error: 'rate_limited' }, { status: 429 })]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === errorMessageFor('rate_limited'));

    expect(result.current.status).toBe(errorMessageFor('rate_limited'));
    expect(result.current.isBusy).toBe(false);
    expect(result.current.guesses).toEqual([]);
  });

  it('marks the round as solved when the player accepts a guess', async () =>
  {
    stubApi([guessResponse('Pferd')]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Gemini rät weiter, sobald du weiterzeichnest.');

    act(() => result.current.markFeedback('accepted'));

    expect(result.current.isSolved).toBe(true);
    expect(result.current.status).toBe('🎉 Lösung manuell akzeptiert!');
  });

  it('saves the finished round and resets the canvas and word', async () =>
  {
    const fetchMock = stubApi([guessResponse('Pferd')]);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Gemini rät weiter, sobald du weiterzeichnest.');

    await act(async () =>
    {
      await result.current.newRound();
    });

    const saveCall = fetchMock.mock.calls.find(([url]) => url === '/api/rounds');    const [, init] = saveCall as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));

    expect(init.method).toBe('POST');
    expect(body).toMatchObject({
      word: 'Giraffe',
      image: DRAWING,
      guesses: [{ guess: 'Pferd' }],
      solved: false,
    });
    expect(result.current.selectedWord).toBeNull();
    expect(result.current.image).toBeNull();
    expect(result.current.guesses).toEqual([]);
    expect(result.current.canvasKey).toBe(1);
    expect(result.current.status).toBe('Wähle ein neues Wort.');
    expect(result.current.saveError).toBeNull();
  });

  it('keeps the round when saving it fails', async () =>
  {
    stubApi([guessResponse('Pferd')], false);

    const { result } = renderHook(() => useGuesser());

    act(() => result.current.choose('Giraffe'));
    act(() => result.current.handleDrawingChange(DRAWING));
    await runCheck();
    await waitUntil(() => result.current.status === 'Gemini rät weiter, sobald du weiterzeichnest.');

    await act(async () =>
    {
      await result.current.newRound();
    });

    expect(result.current.saveError).toBe('Speichern fehlgeschlagen.');
    expect(result.current.selectedWord).toBe('Giraffe');
    expect(result.current.guesses).toHaveLength(1);
    expect(result.current.canvasKey).toBe(0);
  });
});
