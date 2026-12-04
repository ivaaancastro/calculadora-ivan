/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// B8a · P3: los streams viven fuera de ['activities']; un refetch de la lista no los descarta ni los repite.
const { db } = vi.hoisted(() => ({ db: { ids: { recent: [], historical: [] }, streams: {}, dataCalls: 0 } }));

vi.mock('../../utils/dates', () => ({ todayKey: () => '2026-06-15' }));
vi.mock('../../utils/load', () => ({ streamsWindowStart: () => '2026-03-12' }));
vi.mock('../../supabase', () => {
  const chain = () => {
    const q = { cols: '', range: null, ids: null };
    const api = {
      select: (c) => { q.cols = c; return api; },
      eq: () => api,
      gte: () => { q.range = 'recent'; return api; },
      lt: () => { q.range = 'historical'; return api; },
      in: (_c, ids) => { q.ids = ids; return api; },
      not: () => api,
      then: (res) => {
        let data;
        if (q.cols === 'id') data = db.ids[q.range].map((id) => ({ id }));
        else { db.dataCalls++; db.lastCols = q.cols; data = q.ids.map((id) => ({ id, ...db.streams[id] })); }
        return Promise.resolve({ data, error: null }).then(res);
      },
    };
    return api;
  };
  return { supabase: { from: chain, auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) } } };
});

import { useActivityStreamsQuery, setActivityStreams, RECENT_STREAMS_KEY } from '../../hooks/queries/useActivityStreamsQuery';
import { isPartialStreams } from '../../utils/partialStreams';

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => useActivityStreamsQuery({ enabled: true }), { wrapper }) };
};

describe('useActivityStreamsQuery', () => {
  beforeEach(() => {
    db.ids = { recent: ['r1'], historical: ['h1'] };
    db.streams = { r1: { time: { data: [1] } }, h1: { time: { data: [2] } }, r2: { time: { data: [3] } } };
    db.dataCalls = 0;
  });

  it('carga los recientes y la histórica solo bajo demanda', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.streamsById.r1).toBeDefined());
    expect(result.current.streamsById.h1).toBeUndefined();
    expect(result.current.hasLoadedHistoricalStreams).toBe(false);
    act(() => result.current.loadHistoricalStreams());
    await waitFor(() => expect(result.current.hasLoadedHistoricalStreams).toBe(true));
    expect(result.current.streamsById.h1).toBeDefined();
    expect(result.current.streamsById.r1).toBeDefined();
  });

  it('un refetch no repite la descarga y conserva lo cargado; solo pide los nuevos', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.streamsById.r1).toBeDefined());
    act(() => result.current.loadHistoricalStreams());
    await waitFor(() => expect(result.current.hasLoadedHistoricalStreams).toBe(true));
    const calls = db.dataCalls;

    await act(async () => { await result.current.refreshStreams(); });
    expect(db.dataCalls).toBe(calls);
    expect(result.current.streamsById.h1).toBeDefined();

    db.ids.recent = ['r1', 'r2'];
    await act(async () => { await result.current.refreshStreams(); });
    expect(db.dataCalls).toBe(calls + 1);
    await waitFor(() => expect(result.current.streamsById.r2).toBeDefined());
    expect(result.current.streamsById.h1).toBeDefined();
  });

  it('pide solo las 4 claves por ruta JSON y marca el resultado como parcial', async () => {
    db.streams.r1 = { time: { data: [1] }, heartrate: null, watts: { data: [5] }, velocity_smooth: null };
    const { result } = setup();
    await waitFor(() => expect(result.current.streamsById.r1).toBeDefined());
    expect(db.lastCols).toBe('id,time:streams_data->time,heartrate:streams_data->heartrate,watts:streams_data->watts,velocity_smooth:streams_data->velocity_smooth');
    expect(result.current.streamsById.r1).toEqual({ time: { data: [1] }, watts: { data: [5] } });
    expect(isPartialStreams(result.current.streamsById.r1)).toBe(true);
  });

  it('un completo guardado por el detalle no se degrada en un refetch', async () => {
    const { client, result } = setup();
    await waitFor(() => expect(result.current.streamsById.r1).toBeDefined());
    const full = { time: { data: [1] }, latlng: { data: [[1, 2]] } };
    act(() => setActivityStreams(client, 'r1', full));
    await act(async () => { await result.current.refreshStreams(); });
    await waitFor(() => expect(result.current.streamsById.r1).toEqual(full));
    expect(isPartialStreams(result.current.streamsById.r1)).toBe(false);
  });

  it('setActivityStreams fusiona por id', async () => {
    const { client, result } = setup();
    await waitFor(() => expect(result.current.streamsById.r1).toBeDefined());
    act(() => setActivityStreams(client, 'x', { time: { data: [9] } }));
    expect(client.getQueryData(RECENT_STREAMS_KEY)).toMatchObject({ r1: expect.anything(), x: { time: { data: [9] } } });
  });
});
