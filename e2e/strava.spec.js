import { test, expect } from '@playwright/test';
import { setupApp, FIXED_NOW } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

test.describe('Sincronización Strava', () => {
  test('el botón de conexión redirige al flujo OAuth de Strava', async ({ page }) => {
    await setupApp(page, { authenticated: true });
    await gotoReady(page, '/');

    const oauth = page.waitForRequest((r) => r.url().startsWith('https://www.strava.com/oauth/authorize'));
    await page.getByRole('button', { name: 'Conectar con Strava' }).first().click();
    const url = new URL((await oauth).url());
    expect(url.searchParams.get('scope')).toContain('activity:read_all');
    expect(url.searchParams.get('response_type')).toBe('code');
  });

  test('el callback con acceso denegado informa del error', async ({ page }) => {
    await setupApp(page, { authenticated: true });
    await page.goto('/strava-callback?error=access_denied');
    await expect(page.getByText('Acceso denegado por el usuario.')).toBeVisible();
  });

  test('el callback canjea el código en la Edge Function, sin secreto en el cliente', async ({ page }) => {
    const state = { stravaTokenRequests: [] };
    await setupApp(page, { authenticated: true, state });
    const direct = [];
    page.on('request', (r) => {
      if (r.url().startsWith('https://www.strava.com/oauth/token')) direct.push(r.url());
    });
    await page.goto('/strava-callback?code=e2e-code&scope=read,activity:read_all');
    await expect(page.getByText('¡Conectado! Redirigiendo al Laboratorio...')).toBeVisible();
    // Solo el código y el id público de la app; nunca el secreto.
    expect(state.stravaTokenRequests).toEqual([{ grant_type: 'authorization_code', code: 'e2e-code', client_id: 'e2e-strava-client' }]);
    expect(direct).toEqual([]);
  });

  test('el callback sin código informa del error', async ({ page }) => {
    await setupApp(page, { authenticated: true });
    await page.goto('/strava-callback');
    await expect(page.getByText('No se recibió código de Strava.')).toBeVisible();
  });

  test.describe('estado de la sincronización', () => {
    const connected = (extra = {}) => ({ stravaConnected: true, stravaProxyRequests: [], ...extra });

    test('conectado: muestra la última sincronización y sincroniza con el botón', async ({ page }) => {
      const state = connected({ stravaLastSync: new Date(FIXED_NOW.getTime() - 12 * 60000).toISOString() });
      await setupApp(page, { authenticated: true, state });
      await gotoReady(page, '/history');
      const line = page.locator('[data-strava="sync-line"]');
      await expect(line).toContainText('Última sincronización hace 12 min');
      await expect(line.locator('[data-strava="badge"]')).toHaveText('Al día');

      await page.locator('[data-strava="sync"]').first().click();
      await expect.poll(() => state.stravaMarked || 0).toBe(1);
      await expect(line).toContainText('Última sincronización hace un momento');
      expect(state.stravaProxyRequests.some((r) => r.op === 'activities')).toBe(true);
    });

    test('Strava pide esperar tras un 429 y deshabilita el botón', async ({ page }) => {
      const state = connected({ stravaProxyStatus: 429 });
      await setupApp(page, { authenticated: true, state });
      await gotoReady(page, '/history');
      await page.locator('[data-strava="sync"]').first().click();
      await expect(page.locator('[data-strava="sync-line"]')).toContainText(/Strava pide esperar; vuelve a las \d{2}:\d{2}/);
      await expect(page.locator('[data-strava="sync"]').first()).toBeDisabled();
      expect(state.stravaMarked || 0).toBe(0);
    });

    test('hay que volver a conectar Strava cuando el servidor lo pide', async ({ page }) => {
      await setupApp(page, { authenticated: true, state: connected({ stravaStatus: 'reauth_required' }) });
      await gotoReady(page, '/history');
      await expect(page.locator('[data-strava="sync-line"]')).toContainText('Hay que volver a conectar Strava');
      await expect(page.locator('[data-strava="sync"]')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Conectar con Strava' }).first()).toBeVisible();
    });

    test('sin la migración 011 no se rompe ni sale «Conectar»', async ({ page }) => {
      await setupApp(page, { authenticated: true, state: { stravaUnavailable: true } });
      await gotoReady(page, '/history');
      await expect(page.getByRole('button', { name: 'Conectar con Strava' })).toHaveCount(0);
      await expect(page.locator('[data-strava="sync-line"]')).toHaveCount(0);
    });

    test('Ajustes → Cuentas muestra la fila de Strava con su botón', async ({ page }) => {
      await setupApp(page, { authenticated: true, state: connected({ stravaLastSync: new Date(FIXED_NOW.getTime() - 5 * 60000).toISOString() }) });
      await gotoReady(page, '/profile?section=integrations');
      const row = page.locator('[data-strava="settings-row"]');
      await expect(row).toContainText('Última sincronización hace 5 min');
      await expect(row.locator('[data-strava="sync"]')).toBeEnabled();
    });

    test('en el móvil, tirar hacia abajo sincroniza; el botón sigue siendo la alternativa', async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'mobile', 'gesto táctil');
      const state = connected();
      await setupApp(page, { authenticated: true, state });
      await gotoReady(page, '/history');
      // Gesto sintético desde lo alto de la página: tocar, arrastrar 150 px y soltar.
      await page.evaluate(() => {
        const t = (y) => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: y });
        const fire = (type, y, list = [t(y)]) =>
          window.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : list, changedTouches: list, bubbles: true }));
        fire('touchstart', 100);
        fire('touchmove', 250);
        fire('touchend', 250);
      });
      await expect.poll(() => state.stravaProxyRequests.some((r) => r.op === 'activities')).toBe(true);
      await expect(page.locator('[data-strava="sync"]').first()).toBeVisible();
    });
  });
});
