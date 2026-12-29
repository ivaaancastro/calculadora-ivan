import { test, expect } from '@playwright/test';
import { setupApp } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

// Perfil de potencia: la última etiqueta del eje («FTP estimado») no puede salirse de la gráfica.
// Con el margen derecho de antes quedaba 2 px fuera a 390 y a 1440 px.
test('Rendimiento: la etiqueta «FTP estimado» cabe en el perfil de potencia', async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/stats');
  await page.getByRole('tab', { name: 'Potencia' }).filter({ visible: true }).first().click();

  const figure = page.locator('[role="img"][aria-label*="Perfil de potencia"]').first();
  const label = figure.locator('text.recharts-text', { hasText: 'FTP estimado' });
  await expect(label).toBeAttached();

  const { box, text } = await page.evaluate(() => {
    const fig = document.querySelector('[role="img"][aria-label*="Perfil de potencia"]');
    const el = [...fig.querySelectorAll('text.recharts-text')].find((t) => t.textContent === 'FTP estimado');
    return { box: fig.getBoundingClientRect().toJSON(), text: el.getBoundingClientRect().toJSON() };
  });
  expect(text.right, 'la etiqueta no puede salirse por la derecha').toBeLessThanOrEqual(box.right - 4);
  expect(text.left).toBeGreaterThanOrEqual(box.left);
});
