import { describe, it, expect, vi } from 'vitest';

const isNativePlatform = vi.fn();
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => isNativePlatform() } }));

import { isNativeApp } from '../../utils/platform';

describe('isNativeApp', () => {
  it('es true dentro de la app de iOS y false en el navegador', () => {
    isNativePlatform.mockReturnValue(true);
    expect(isNativeApp()).toBe(true);
    isNativePlatform.mockReturnValue(false);
    expect(isNativeApp()).toBe(false);
  });
});
