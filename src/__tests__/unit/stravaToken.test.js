import { describe, it, expect, vi, beforeEach } from 'vitest';

const invokeMock = vi.fn();
vi.mock('../../supabase', () => ({
  supabase: { functions: { invoke: (...args) => invokeMock(...args) } },
}));

import { exchangeStravaCode } from '../../services/stravaToken';

describe('stravaToken (Edge Function strava-token)', () => {
  beforeEach(() => invokeMock.mockReset());

  it('canjea el código con grant_type=authorization_code', async () => {
    invokeMock.mockResolvedValue({ data: { connected: true }, error: null });
    await expect(exchangeStravaCode('abc')).resolves.toEqual({ connected: true });
    expect(invokeMock).toHaveBeenCalledWith('strava-token', {
      body: expect.objectContaining({ grant_type: 'authorization_code', code: 'abc' }),
    });
  });

  it('no ofrece refresco al cliente y nunca envía el secreto', async () => {
    invokeMock.mockResolvedValue({ data: { connected: true }, error: null });
    await exchangeStravaCode('abc');
    for (const [, opts] of invokeMock.mock.calls) {
      expect(Object.keys(opts.body)).not.toContain('client_secret');
      expect(Object.keys(opts.body)).not.toContain('refresh_token');
    }
  });

  it('propaga el mensaje { error } de la función', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'Edge Function returned a non-2xx status code', context: { json: async () => ({ error: 'Bad Request' }) } },
    });
    await expect(exchangeStravaCode('caducado')).rejects.toThrow('Bad Request');
  });

  it('usa el mensaje del error si el cuerpo no es JSON', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'Failed to send a request to the Edge Function', context: { json: async () => { throw new Error('x'); } } },
    });
    await expect(exchangeStravaCode('abc')).rejects.toThrow('Failed to send a request to the Edge Function');
  });

  it('rechaza una respuesta que no confirma la conexión (y nunca espera tokens)', async () => {
    invokeMock.mockResolvedValue({ data: { access_token: 'a' }, error: null });
    await expect(exchangeStravaCode('abc')).rejects.toThrow('Respuesta de token de Strava inválida');
  });
});
