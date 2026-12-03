// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MAIN_TABS, MAIN_TAB_PATHS } from '../../utils/mainTabs';
import { MainTabsView } from '../../components/dashboard/MainTabsView';

const views = {
  analytics: <p>V-analytics</p>,
  stats: <p>V-stats</p>,
  calendar: <p>V-calendar</p>,
  health: <p>V-health</p>,
  history: <p>V-history</p>,
};

const fakeViewport = (desktop) => {
  window.matchMedia = () => ({ matches: desktop, addEventListener() {}, removeEventListener() {} });
};

const shown = (container) => [...container.querySelectorAll('p')].map((p) => p.textContent).sort();
const ui = (path, index) => (
  <MemoryRouter initialEntries={[path]}>
    <MainTabsView activeIndex={index} onChangeTab={() => {}} views={views} />
  </MemoryRouter>
);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('rutas de las pestañas principales (D17)', () => {
  it('conserva las 5 rutas y su orden', () => {
    expect(MAIN_TAB_PATHS).toEqual(['/', '/stats', '/calendar', '/health', '/history']);
    expect(MAIN_TABS.map((t) => t.view)).toEqual(['analytics', 'stats', 'calendar', 'health', 'history']);
  });

  it.each(MAIN_TABS)('$path: escritorio monta solo su vista y ningún carrusel', ({ path, view }) => {
    fakeViewport(true);
    const { container } = render(ui(path, MAIN_TAB_PATHS.indexOf(path)));
    expect(shown(container)).toEqual([`V-${view}`]);
    expect(container.querySelector('.will-change-transform')).toBeNull();
  });
});

describe('árbol visible (B8a P2)', () => {
  it('móvil: al empezar solo monta la activa y deja los 5 huecos', () => {
    fakeViewport(false);
    vi.useFakeTimers();
    const { container } = render(ui('/calendar', 2));
    expect(shown(container)).toEqual(['V-calendar']);
    expect(container.querySelectorAll('.min-w-full.shrink-0')).toHaveLength(5);
  });

  it('móvil: en reposo precalienta las vecinas, no el resto', () => {
    fakeViewport(false);
    vi.useFakeTimers();
    const { container } = render(ui('/calendar', 2));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(shown(container)).toEqual(['V-calendar', 'V-health', 'V-stats']);
  });

  it('móvil: una pestaña visitada sigue montada al cambiar', () => {
    fakeViewport(false);
    vi.useFakeTimers();
    const { container, rerender } = render(ui('/', 0));
    rerender(ui('/history', 4));
    expect(shown(container)).toEqual(['V-analytics', 'V-history']);
    rerender(ui('/', 0));
    expect(shown(container)).toEqual(['V-analytics', 'V-history']);
  });
});
