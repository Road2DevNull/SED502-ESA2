// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import GuessPanel from './GuessPanel';

/*
*****************************************************************************
*                                renderPanel                                *
* ------------------------------------------------------------------------- *
* Renders the panel with default props that tests can override.             *
* Returns: Nothing because the function renders into the test document.     *
*****************************************************************************
*/
function renderPanel(overrides: Partial<ComponentProps<typeof GuessPanel>> = {}): void
{
  render(
    <GuessPanel
      guesses={[]}
      status="Zeichne los!"
      isBusy={false}
      isSolved={false}
      onFeedback={vi.fn()}
      hasSelectedWord
      historyEndRef={createRef<HTMLLIElement>()}
      {...overrides}
    />,
  );
}

afterEach(() =>
{
  cleanup();
});

describe('GuessPanel', () =>
{
  it('shows the empty state before the first stroke', () =>
  {
    renderPanel();

    expect(screen.queryByText(/Zeichne deinen ersten Strich/)).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('shows the loading state', () =>
  {
    renderPanel({ isBusy: true });

    expect(screen.getByText(/ANALYSIERT/)).toBeTruthy();
  });

  it('reports feedback for the latest guess', () =>
  {
    const onFeedback = vi.fn();
    renderPanel({ guesses: [{ guess: 'Katze', explanation: '' }], onFeedback });

    fireEvent.click(screen.getByRole('button', { name: 'Falsch' }));
    expect(onFeedback).toHaveBeenCalledWith('wrong');
  });

  it('lists all guesses in order', () =>
  {
    renderPanel({
      guesses: [{ guess: 'Katze', explanation: '' }, { guess: 'Hund', explanation: '' }],
    });

    expect(screen.getAllByRole('listitem').map((item) => within(item).getByRole('strong').textContent)).toEqual(['Katze', 'Hund']);
  });

  it('announces a solved round', () =>
  {
    renderPanel({ isSolved: true, guesses: [{ guess: 'Giraffe', explanation: '' }] });

    expect(screen.getByRole('heading', { name: 'Erwischt!' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
