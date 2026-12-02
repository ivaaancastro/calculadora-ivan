import { test, expect } from '@playwright/test';
import { setupApp } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

// B8a · P1: una sola consulta de bienestar por carga, con columnas explícitas.
test('Al arrancar y recorrer pantallas hay una sola petición a wellness_data', async ({ page }) => {
  const urls = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().includes('/rest/v1/wellness_data')) urls.push(r.url());
  });
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/', '/');
  for (const path of ['/health', '/stats']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  // `goto` recarga la app: cada carga pide una vez; dentro de una carga, nunca más.
  expect(urls.length).toBeLessThanOrEqual(3);
  for (const u of urls) expect(decodeURIComponent(u)).not.toMatch(/select=\*/);
});

test('Navegar dentro de la app no repite la petición de bienestar', async ({ page }) => {
  let count = 0;
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().includes('/rest/v1/wellness_data')) count++;
  });
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/', '/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: /salud/i }).first().click();
  await page.waitForLoadState('networkidle');
  expect(count).toBe(1);
});
