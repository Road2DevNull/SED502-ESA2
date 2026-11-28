import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiFailure } from './apiUtils';
import { parseStreamEvent, requestStream } from './streamEvents';
import type { StreamEvent } from './streamEvents';

const ENDPOINT = '/api/guess';

function createNdjsonResponse(chunks: string[]): Response
{
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller)
    {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));

      controller.close();
    },
  });

  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' },
  });
}

async function consumeStream(): Promise<StreamEvent[]>
{
  const events: StreamEvent[] = [];

  for await (const event of requestStream(ENDPOINT, {}, new AbortController().signal))
  {
    events.push(event);
  }

  return events;
}

async function collectEvents(chunks: string[]): Promise<StreamEvent[]>
{
  vi.stubGlobal('fetch', vi.fn(async () => createNdjsonResponse(chunks)));

  return consumeStream();
}

afterEach(() =>
{
  vi.unstubAllGlobals();
});

describe('parseStreamEvent', () =>
{
  it('accepts every known event type', () =>
  {
    expect(parseStreamEvent({ type: 'guess', guess: 'Himmel' })).toEqual({ type: 'guess', guess: 'Himmel' });
    expect(parseStreamEvent({ type: 'text', text: 'Gut gemacht' })).toEqual({ type: 'text', text: 'Gut gemacht' });
    expect(parseStreamEvent({ type: 'error', error: 'rate_limited' })).toEqual({ type: 'error', error: 'rate_limited' });
    expect(parseStreamEvent({ type: 'done' })).toEqual({ type: 'done' });
  });

  it('accepts the school grade boundaries 1 and 6', () =>
  {
    expect(parseStreamEvent({ type: 'grade', grade: 1 })).toEqual({ type: 'grade', grade: 1 });
    expect(parseStreamEvent({ type: 'grade', grade: 6 })).toEqual({ type: 'grade', grade: 6 });
  });

  it.each([0, 7, 2.5, '3', null])('rejects the invalid grade %s', (grade) =>
  {
    expect(() => parseStreamEvent({ type: 'grade', grade })).toThrow(ApiFailure);
  });

  it.each([
    null,
    'text',
    { type: 'unknown' },
    { type: 'text' },
    { type: 'guess', guess: 42 },
  ])('rejects the malformed event %j', (value) =>
  {
    expect(() => parseStreamEvent(value)).toThrow(ApiFailure);
  });
});

describe('requestStream', () =>
{
  it('joins lines split across chunks and stops after done', async () =>
  {
    const events = await collectEvents([
      '{"type":"guess","gu',
      'ess":"Himmel"}\n{"type":"text","text":"Gut"}\n',
      '{"type":"done"}\n{"type":"text","text":"ignored"}\n',
    ]);

    expect(events).toEqual([
      { type: 'guess', guess: 'Himmel' },
      { type: 'text', text: 'Gut' },
      { type: 'done' },
    ]);
  });

  it('throws the error code of a failed response', async () =>
  {
    vi.stubGlobal('fetch', vi.fn(async () =>
      new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429 })));

    await expect(consumeStream()).rejects.toMatchObject({ code: 'rate_limited' });
  });

  it('falls back to upstream_error when a failed response has no code', async () =>
  {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { status: 502 })));

    await expect(consumeStream()).rejects.toMatchObject({ code: 'upstream_error' });
  });

  it('throws the code of an error event in the stream', async () =>
  {
    await expect(collectEvents(['{"type":"error","error":"upstream_unavailable"}\n']))
      .rejects.toMatchObject({ code: 'upstream_unavailable' });
  });

  it('throws stream_incomplete when the stream ends without done', async () =>
  {
    await expect(collectEvents(['{"type":"text","text":"Halb"}\n']))
      .rejects.toMatchObject({ code: 'stream_incomplete' });
  });

  it('throws invalid_stream for a malformed JSON line', async () =>
  {
    await expect(collectEvents(['not json\n'])).rejects.toMatchObject({ code: 'invalid_stream' });
  });

  it('throws network when fetch itself fails', async () =>
  {
    vi.stubGlobal('fetch', vi.fn(async () =>
    {
      throw new TypeError('Failed to fetch');
    }));

    await expect(consumeStream()).rejects.toMatchObject({ code: 'network' });
  });
});
