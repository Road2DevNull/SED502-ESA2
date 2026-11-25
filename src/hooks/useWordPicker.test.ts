// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { pickRandomWords, useWordPicker, WORD_COUNT } from './useWordPicker';

afterEach(() =>
{
  cleanup();
});

describe('pickRandomWords', () =>
{
  it('returns five distinct words', () =>
  {
    const words = pickRandomWords();

    expect(words).toHaveLength(WORD_COUNT);
    expect(new Set(words).size).toBe(WORD_COUNT);
  });
});

describe('useWordPicker', () =>
{
  it('offers five words at the start without a locked word', () =>
  {
    const { result } = renderHook(() => useWordPicker());

    expect(result.current.words).toHaveLength(WORD_COUNT);
    expect(result.current.lockedWord).toBeNull();
  });

  it('locks an offered word', () =>
  {
    const { result } = renderHook(() => useWordPicker());
    const [firstWord] = result.current.words;

    act(() => result.current.lock(firstWord));

    expect(result.current.lockedWord).toBe(firstWord);
  });

  it('ignores a word that was not offered', () =>
  {
    const { result } = renderHook(() => useWordPicker());

    act(() => result.current.lock('Nicht im Angebot'));

    expect(result.current.lockedWord).toBeNull();
  });

  it('does not re-roll or change the word while locked', () =>
  {
    const { result } = renderHook(() => useWordPicker());
    const [firstWord, secondWord] = result.current.words;
    const wordsBefore = result.current.words;

    act(() => result.current.lock(firstWord));
    act(() => result.current.lock(secondWord));
    act(() => result.current.reroll());

    expect(result.current.lockedWord).toBe(firstWord);
    expect(result.current.words).toBe(wordsBefore);
  });

  it('re-rolls to a new list of five words', () =>
  {
    const { result } = renderHook(() => useWordPicker());
    const wordsBefore = result.current.words;

    act(() => result.current.reroll());

    expect(result.current.words).not.toBe(wordsBefore);
    expect(result.current.words).toHaveLength(WORD_COUNT);
  });

  it('unlocks and offers new words', () =>
  {
    const { result } = renderHook(() => useWordPicker());

    act(() => result.current.lock(result.current.words[0]));
    act(() => result.current.unlock());

    expect(result.current.lockedWord).toBeNull();
    expect(result.current.words).toHaveLength(WORD_COUNT);
  });
});
