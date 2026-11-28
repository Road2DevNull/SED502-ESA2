// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { usePageMeta } from './usePageMeta';

function addDescriptionMeta(): HTMLMetaElement
{
  const meta = document.createElement('meta');

  meta.name = 'description';
  meta.content = 'Platzhalter';
  document.head.append(meta);

  return meta;
}

beforeEach(() =>
{
  window.localStorage.clear();
});

afterEach(() =>
{
  document.querySelector('meta[name="description"]')?.remove();
  document.title = '';
});

describe('usePageMeta', () =>
{
  it('sets the title and description', () =>
  {
    const meta = addDescriptionMeta();

    renderHook(() => usePageMeta('Zeichnen', 'Zeichne und lass Gemini raten.'));

    expect(document.title).toBe('Zeichnen · pAIn-t');
    expect(meta.content).toBe('Zeichne und lass Gemini raten.');
  });

  it('updates the title when the page changes', () =>
  {
    addDescriptionMeta();

    const { rerender } = renderHook(
      ({ title }) => usePageMeta(title, 'Beschreibung'),
      { initialProps: { title: 'Verlauf' } },
    );

    rerender({ title: 'Bot Ross Paint Academy' });

    expect(document.title).toBe('Bot Ross Paint Academy · pAIn-t');
  });

  it('does not fail when the page has no description tag', () =>
  {
    renderHook(() => usePageMeta('Bot Ross Paint Academy', 'Beschreibung'));

    expect(document.title).toBe('Bot Ross Paint Academy · pAIn-t');
    expect(document.querySelector('meta[name="description"]')).toBeNull();
  });
});
