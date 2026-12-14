import { describe, it, expect } from 'vitest';
import { GARMIN_ORIGIN, INTERVALS_ORIGIN, dataOriginText, hasGarminWellness } from '../../utils/dataOrigin';

describe('atribución del origen', () => {
  it('solo un true explícito cuenta como Garmin', () => {
    expect(hasGarminWellness({ icu_garmin_download_wellness: true })).toBe(true);
    for (const value of [false, null, undefined, 'true', 1]) {
      expect(hasGarminWellness({ icu_garmin_download_wellness: value })).toBe(false);
    }
    expect(hasGarminWellness(undefined)).toBe(false);
  });

  it('sin datos reales no atribuye nada', () => {
    expect(dataOriginText({ hasData: false, garmin: true })).toBeNull();
  });

  it('sin respuesta del atleta (cargando o error) no nombra Garmin', () => {
    expect(dataOriginText({ hasData: true, garmin: undefined })).toBe(INTERVALS_ORIGIN);
    expect(dataOriginText({ hasData: true, garmin: true })).toBe(GARMIN_ORIGIN);
  });
});
