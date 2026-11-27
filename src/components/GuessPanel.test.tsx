// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import type { GuessPanelProps } from './GuessPanel';
import GuessPanel from './GuessPanel';

/*
*****************************************************************************
*                                renderPanel                                *
* ------------------------------------------------------------------------- *
* Renders the panel with default props that tests can override.             *
* Returns: Nothing because the function renders into the test document.     *
*****************************************************************************
*/
function renderPanel(overrides: Partial<GuessPanelProps> = {}): void
{
  render(
    <GuessPanel
      guesses={[]}
      status="drawing"
      isBusy={false}
      error={null}
      hasSelectedWord
      hasDrawing={false}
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

    expect(screen.getByRole('status').textContent).toBe('Zeichne deinen ersten Strich, dann rät Gemini.');
    expect(screen.getByText(/Noch keine Vermutung/)).toBeTruthy();
  });

  it('shows the loading state', () =>
  {
    renderPanel({ isBusy: true, hasDrawing: true });

    expect(screen.getByRole('status').textContent).toBe('Gemini betrachtet deine Zeichnung …');
  });

  it('shows the error message as alert', () =>
  {
    renderPanel({ error: 'Ein Fehler' });

    expect(screen.getByRole('alert').textContent).toBe('Ein Fehler');
  });

  it('lists all guesses in order', () =>
  {
    renderPanel({
      hasDrawing: true,
      guesses: [{ guess: 'Katze', explanation: '' }, { guess: 'Hund', explanation: '' }],
    });

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Katze', 'Hund']);
    expect(screen.queryByText(/Noch keine Vermutung/)).toBeNull();
  });

  it('announces a solved round', () =>
  {
    renderPanel({ status: 'solved', hasDrawing: true, guesses: [{ guess: 'Giraffe', explanation: '' }] });

    expect(screen.getByRole('status').textContent).toBe('Gemini hat dein Wort erraten!');
  });
});
