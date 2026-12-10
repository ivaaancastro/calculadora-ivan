// Lista blanca de `strava-proxy`: solo tres operaciones, con parámetros validados y URL fija.
import { describe, it, expect } from 'vitest';
import { buildStravaUrl } from '../../../supabase/functions/_shared/stravaOps.ts';

describe('strava-proxy: lista blanca', () => {
  it('activities: URL fija con page, per_page y after', () => {
    expect(buildStravaUrl({ op: 'activities', params: { page: 2, per_page: 200, after: 1700000000 } }))
      .toEqual({ url: 'https://www.strava.com/api/v3/athlete/activities?per_page=200&page=2&after=1700000000' });
    expect(buildStravaUrl({ op: 'activities' })).toEqual({ url: 'https://www.strava.com/api/v3/athlete/activities?per_page=200&page=1' });
  });

  it('streams y laps solo aceptan un id entero', () => {
    expect(buildStravaUrl({ op: 'streams', params: { id: 123 } }).url).toContain('/activities/123/streams?keys=time,');
    expect(buildStravaUrl({ op: 'laps', params: { id: '456' } }).url).toBe('https://www.strava.com/api/v3/activities/456/laps');
  });

  it.each([
    [{ op: 'streams', params: { id: '1/../../athlete' } }],
    [{ op: 'streams', params: { id: -1 } }],
    [{ op: 'laps', params: { id: 1.5 } }],
    [{ op: 'activities', params: { page: 0 } }],
    [{ op: 'activities', params: { per_page: 500 } }],
    [{ op: 'activities', params: { after: 'x' } }],
    [{ op: 'athlete', params: {} }],
    [{ op: 'url', params: { url: 'https://evil.example' } }],
    [null],
  ])('rechaza %j', (body) => {
    expect(buildStravaUrl(body)).toHaveProperty('error');
  });

  it('nunca construye una URL fuera de strava.com/api/v3', () => {
    for (const op of ['activities', 'streams', 'laps']) {
      const r = buildStravaUrl({ op, params: { id: 9, page: 1 } });
      expect(r.url.startsWith('https://www.strava.com/api/v3/')).toBe(true);
    }
  });
});
