// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useGuesser } from './useGuesser';

const DRAWING = 'data:image/png;base64,AAAA';

afterEach(() =>
{
  cleanup();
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
});
