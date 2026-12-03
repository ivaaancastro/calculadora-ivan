// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMediaQuery } from '../../hooks/useMediaQuery';

describe('useMediaQuery', () => {
  it('sin matchMedia devuelve el valor de respaldo', () => {
    window.matchMedia = undefined;
    expect(renderHook(() => useMediaQuery('(min-width: 768px)', false)).result.current).toBe(false);
  });

  it('sigue los cambios de la consulta', () => {
    const subs = new Set();
    const mq = { matches: false, addEventListener: (_, f) => subs.add(f), removeEventListener: (_, f) => subs.delete(f) };
    window.matchMedia = () => mq;
    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);
    act(() => {
      mq.matches = true;
      subs.forEach((f) => f());
    });
    expect(result.current).toBe(true);
    unmount();
    expect(subs.size).toBe(0);
  });
});
