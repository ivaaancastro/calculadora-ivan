import { test, expect } from '@playwright/test';
import { setupApp, SUPABASE_URL, MOCK_PROFILE } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

// Credenciales falsas: toda petición a intervals.icu se intercepta aquí.
const CREDENTIALS = { intervals_athlete_id: 'i000000', intervals_api_key: 'e2e-fake-key' };
const CORS = { 'access-control-allow-origin': '*' };

/**
 * Prepara la app con Intervals.icu configurado y cuenta cada sincronización.
 * `status` es la respuesta de Intervals; `failLastSynced` hace fallar el guardado de la fecha.
 */
async function setupIntervals(page, { status = 200, failLastSynced = false } = {}) {
  const calls = { athlete: 0, wellness: 0, wellnessUpsert: 0, lastSynced: 0 };
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await setupApp(page, { authenticated: true, state: { profile: CREDENTIALS } });

  const profile = { ...MOCK_PROFILE, ...CREDENTIALS, intervals_last_synced: null };

  await page.route('https://intervals.icu/**', (route) => {
    const isWellness = new URL(route.request().url()).pathname.endsWith('/wellness');
    calls[isWellness ? 'wellness' : 'athlete'] += 1;
    const body = isWellness ? [{ id: '2026-06-15', hrv: 60 }] : {};
    return route.fulfill({
      status,
      headers: CORS,
      contentType: 'application/json',
      body: JSON.stringify(status === 200 ? body : { error: 'unauthorized' }),
    });
  });

  await page.route(`${SUPABASE_URL}/rest/v1/wellness_data*`, (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    calls.wellnessUpsert += 1;
    return route.fallback();
  });

  await page.route(`${SUPABASE_URL}/rest/v1/profiles*`, (route) => {
    const req = route.request();
    if (req.method() === 'PATCH') {
      calls.lastSynced += 1;
      if (failLastSynced) {
        return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"fallo simulado"}' });
      }
      Object.assign(profile, req.postDataJSON());
    }
    const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(single ? profile : [profile]) });
  });

  return { calls, errors };
}

/** Provoca nuevos renderizados recorriendo la app y comprueba que sigue en pie. */
async function expectAlive(page, errors) {
  await page.getByRole('link', { name: 'Actividades' }).first().click();
  await expect(page).toHaveURL(/\/activities/);
  await page.getByRole('link', { name: 'Inicio' }).first().click();
  await expect(page.getByText('Vaya, algo se ha roto')).toHaveCount(0);
  expect(errors.filter((e) => e.includes('Maximum update depth'))).toEqual([]);
}

test.describe('Auto-sync de Intervals.icu', () => {
  test('sincroniza una sola vez y no repite al recargar', async ({ page }) => {
    const { calls, errors } = await setupIntervals(page);
    await gotoReady(page, '/');
    await expect(page.getByText(/Intervals sincronizado/)).toBeVisible();
    await expectAlive(page, errors);
    expect(calls).toEqual({ athlete: 1, wellness: 1, wellnessUpsert: 1, lastSynced: 1 });

    const profileRead = page.waitForResponse((r) => r.url().includes('/rest/v1/profiles'));
    await page.reload();
    await profileRead;
    await expectAlive(page, errors);
    expect(calls.athlete).toBe(1);
  });

  test('con 401 lo intenta una sola vez y avisa', async ({ page }) => {
    const { calls, errors } = await setupIntervals(page, { status: 401 });
    await gotoReady(page, '/');
    await expect(page.getByText(/Error al sincronizar/).first()).toBeVisible();
    await expectAlive(page, errors);
    expect(calls).toEqual({ athlete: 1, wellness: 0, wellnessUpsert: 0, lastSynced: 0 });
  });

  test('si falla guardar la fecha, avisa y no repite', async ({ page }) => {
    const { calls, errors } = await setupIntervals(page, { failLastSynced: true });
    await gotoReady(page, '/');
    await expect(page.getByText(/Error al sincronizar/).first()).toBeVisible();
    await expectAlive(page, errors);
    expect(calls).toEqual({ athlete: 1, wellness: 1, wellnessUpsert: 1, lastSynced: 1 });
  });
});
