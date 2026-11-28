// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorMessageFor } from '../errorMessages';
import { useCoachGrade } from './useCoachGrade';

const DRAWING = 'data:image/png;base64,AAAA';

function stubCoachResponse(response: Response): ReturnType<typeof vi.fn>
{
  const fetchMock = vi.fn(async () => response);

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

function ndjson(lines: object[]): Response
{
  return new Response(lines.map((line) => `${JSON.stringify(line)}\n`).join(''), {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' },
  });
}

afterEach(() =>
{
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('useCoachGrade', () =>
{
  it('starts idle and stores the grade and the joined coach text', async () =>
  {
    const fetchMock = stubCoachResponse(ndjson([
      { type: 'grade', grade: 3 },
      { type: 'text', text: 'Gut gemacht. ' },
      { type: 'text', text: 'Mehr Kontrast hilft.' },
      { type: 'done' },
    ]));

    const { result } = renderHook(() => useCoachGrade());

    expect(result.current.state).toEqual({ status: 'idle' });

    await act(async () =>
    {
      await result.current.requestGrade(DRAWING);
    });

    expect(result.current.state).toEqual({
      status: 'success',
      grade: 3,
      text: 'Gut gemacht. Mehr Kontrast hilft.',
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];

    expect(JSON.parse(String(init.body))).toEqual({ image: DRAWING });
  });

  it('shows the message of a failed response', async () =>
  {
    stubCoachResponse(Response.json({ error: 'rate_limited' }, { status: 429 }));

    const { result } = renderHook(() => useCoachGrade());

    await act(async () =>
    {
      await result.current.requestGrade(DRAWING);
    });

    expect(result.current.state).toEqual({
      status: 'error',
      message: errorMessageFor('rate_limited'),
    });
  });

  it('rejects text that arrives before the grade', async () =>
  {
    stubCoachResponse(ndjson([{ type: 'text', text: 'Zu früh' }, { type: 'done' }]));

    const { result } = renderHook(() => useCoachGrade());

    await act(async () =>
    {
      await result.current.requestGrade(DRAWING);
    });

    expect(result.current.state).toEqual({
      status: 'error',
      message: errorMessageFor('invalid_stream'),
    });
  });

  it('reports an incomplete response when no grade was sent', async () =>
  {
    stubCoachResponse(ndjson([{ type: 'done' }]));

    const { result } = renderHook(() => useCoachGrade());

    await act(async () =>
    {
      await result.current.requestGrade(DRAWING);
    });

    expect(result.current.state).toEqual({
      status: 'error',
      message: errorMessageFor('stream_incomplete'),
    });
  });
});
