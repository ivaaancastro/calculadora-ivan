import { describe, it, expect } from 'vitest';
import { STRAVA_APP_STATE, buildAppReturnUrl, parseStravaReturn } from '../../services/stravaApp';

describe('stravaApp (vuelta de Strava a la app de iOS)', () => {
  it('reenvía el código al esquema forma://', () => {
    const url = buildAppReturnUrl(new URLSearchParams(`code=abc123&state=${STRAVA_APP_STATE}&scope=read`));
    expect(url).toBe('forma://strava-callback?code=abc123');
  });

  it('reenvía el error de Strava (acceso denegado)', () => {
    const url = buildAppReturnUrl(new URLSearchParams('error=access_denied'));
    expect(url).toBe('forma://strava-callback?error=access_denied');
  });

  it('sin código ni error indica missing_code', () => {
    expect(buildAppReturnUrl(new URLSearchParams(''))).toBe('forma://strava-callback?error=missing_code');
  });

  it('parseStravaReturn devuelve el código o el error', () => {
    expect(parseStravaReturn('forma://strava-callback?code=abc123')).toEqual({ code: 'abc123' });
    expect(parseStravaReturn('forma://strava-callback?error=access_denied')).toEqual({ error: 'access_denied' });
  });

  it('parseStravaReturn ignora URLs que no son de Strava', () => {
    expect(parseStravaReturn('forma://otra-cosa?code=x')).toBeNull();
    expect(parseStravaReturn('https://evil.example/strava-callback?code=x')).toBeNull();
    expect(parseStravaReturn(undefined)).toBeNull();
  });
});
