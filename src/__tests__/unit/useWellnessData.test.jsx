/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const select = vi.fn();
const from = vi.fn();
vi.mock('../../supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    from: (...a) => { from(...a); return { select: (...s) => { select(...s); return chain; } }; },
  },
}));

let rows = [];
const chain = { eq: () => chain, gte: () => chain, order: () => Promise.resolve({ data: rows, error: null }) };

import { useWellnessData } from '../../hooks/useWellnessData';
import { WELLNESS_COLS } from '../../hooks/queries/useWellnessQuery';

const wrapper = (client) => ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('useWellnessData — una sola consulta', () => {
  beforeEach(() => { select.mockClear(); from.mockClear(); rows = []; vi.stubGlobal('fetch', vi.fn()); });

  it('dos instancias comparten una petición con columnas explícitas', async () => {
    rows = [{ date: '2026-06-10', hrv: 60, sleep_secs: 27000, readiness: 80, vo2max: 50 }];
    const c = client();
    const a = renderHook(() => useWellnessData({ activities: [], settings: {} }), { wrapper: wrapper(c) });
    const b = renderHook(() => useWellnessData({ activities: [], settings: {} }), { wrapper: wrapper(c) });
    await waitFor(() => expect(a.result.current.loading).toBe(false));
    await waitFor(() => expect(b.result.current.loading).toBe(false));
    expect(from).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith(WELLNESS_COLS);
    expect(WELLNESS_COLS).not.toContain('*');
    expect(a.result.current.wellnessData[0]).toMatchObject({ hrv: 60, sleep: 7.5, readiness: 80, stress: null, isSimulated: false });
  });

  it('cambiar settings o actividades no repite la consulta', async () => {
    const c = client();
    const { result, rerender } = renderHook(({ s, act }) => useWellnessData({ activities: act, settings: s }), {
      wrapper: wrapper(c), initialProps: { s: {}, act: [] },
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ s: { fcReposo: 48 }, act: [] });
    rerender({ s: { fcReposo: 48 }, act: [{ date: '2026-06-01', duration: 3600, type: 'Run' }] });
    expect(from).toHaveBeenCalledTimes(1);
  });

  it('sin filas usa el simulador y no llama a Intervals.icu', async () => {
    const { result } = renderHook(() => useWellnessData({ activities: [], settings: { intervalsId: 'i1', intervalsKey: 'k' } }), { wrapper: wrapper(client()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.wellnessData.length).toBe(181);
    expect(result.current.wellnessData[0].isSimulated).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });
});
