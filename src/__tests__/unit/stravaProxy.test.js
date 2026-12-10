import { describe, it, expect, vi, beforeEach } from 'vitest';

const invokeMock = vi.fn();
const rpcMock = vi.fn();
vi.mock('../../supabase', () => ({
  supabase: { functions: { invoke: (...a) => invokeMock(...a) }, rpc: (...a) => rpcMock(...a) },
}));

import { stravaProxy, StravaApiError, fetchStravaStatus } from '../../services/stravaProxy';

describe('stravaProxy (Edge Function strava-proxy)', () => {
  beforeEach(() => { invokeMock.mockReset(); rpcMock.mockReset(); });

  it('envía solo { op, params }: ni token ni URL', async () => {
    invokeMock.mockResolvedValue({ data: [], error: null });
    await stravaProxy('activities', { page: 2, per_page: 200 });
    expect(invokeMock).toHaveBeenCalledWith('strava-proxy', { body: { op: 'activities', params: { page: 2, per_page: 200 } } });
  });

  it('un 429 llega como StravaApiError con status 429 (hay que parar)', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'x', context: { status: 429, json: async () => ({ error: 'rate_limit' }) } },
    });
    const err = await stravaProxy('streams', { id: 1 }).catch((e) => e);
    expect(err).toBeInstanceOf(StravaApiError);
    expect(err.status).toBe(429);
  });

  it('un 401 llega con status 401 (reconectar)', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'x', context: { status: 401, json: async () => ({ error: 'reauth_required' }) } },
    });
    await expect(stravaProxy('laps', { id: 1 })).rejects.toMatchObject({ status: 401 });
  });

  it('el estado de la conexión no incluye tokens y falla en cerrado', async () => {
    rpcMock.mockResolvedValue({ data: { connected: true, status: 'active', last_sync_at: null }, error: null });
    expect(Object.keys(await fetchStravaStatus())).toEqual(['connected', 'status', 'last_sync_at']);
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom' } });
    expect((await fetchStravaStatus()).connected).toBe(false);
  });
});
