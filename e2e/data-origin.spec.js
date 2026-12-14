// Atribución del origen de los datos de bienestar (fix/cierre-pendientes, D1 y D2).
import { test, expect } from '@playwright/test';
import { FIXED_NOW, setupApp } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

// Con la sincronización de hoy ya hecha, el auto-sync no lanza peticiones.
const CONNECTED = {
  intervals_athlete_id: 'i12345',
  intervals_api_key: 'e2e-intervals-key',
  intervals_last_synced: FIXED_NOW.toISOString(),
};

const origin = (page) => page.locator('[data-origin="wellness"]').first();

for (const [name, athlete, text] of [
  ['nombra Garmin si la cuenta descarga su bienestar', { icu_garmin_download_wellness: true }, 'Incluye datos de Garmin vía intervals.icu'],
  ['no nombra Garmin si el campo no viene', {}, 'Datos vía intervals.icu'],
]) {
  test(`Salud ${name}`, async ({ page }) => {
    await setupApp(page, { authenticated: true, state: { profile: CONNECTED, athlete } });
    await gotoReady(page, '/health', '/health');
    await expect(origin(page)).toHaveText(text);
  });
}
