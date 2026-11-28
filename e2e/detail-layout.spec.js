import { test, expect } from '@playwright/test';
import { setupApp, DETAIL_ACTIVITY_ID } from './support/mockApp.js';
import { gotoReady, horizontalOverflow } from './support/ui.js';

// spec-detalle-actividad: gráficas antes de la valoración y mapa fijo mientras se recorren (D1, D2).
const open = (page) => gotoReady(page, `/activity/${DETAIL_ACTIVITY_ID}`, '/history');
const box = (page, name) => page.locator(`[data-detail="${name}"]`).boundingBox();

for (const [name, width, height] of [['escritorio', 1440, 900], ['móvil', 390, 844]]) {
  test.describe(`Detalle: disposición (${name})`, () => {
    test.use({ viewport: { width, height } });

    test.beforeEach(async ({ page }) => {
      await setupApp(page, { authenticated: true });
      await open(page);
    });

    test('orden: cifras, recorrido, zonas, potencia y valoración', async ({ page }) => {
      const tops = [];
      for (const b of ['hero', 'charts', 'zones', 'power-peaks', 'sidebar']) tops.push((await box(page, b)).y);
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      expect(await horizontalOverflow(page)).toBe(0);
    });

    test('el mapa sigue a la vista al bajar por las gráficas', async ({ page }) => {
      await page.locator('[data-detail="track"]').nth(3).evaluate((el) => el.scrollIntoView({ block: 'end' }));
      const map = page.locator('[data-detail="map"]');
      const header = await box(page, 'header');
      await expect.poll(async () => (await map.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height - 1);
      await expect(map).toBeInViewport({ ratio: 0.99 });
      const m = await map.boundingBox();
      const track = await page.locator('[data-detail="track"]').nth(3).boundingBox();
      if (width >= 1024) expect(m.x).toBeGreaterThanOrEqual(track.x + track.width);
      else expect(track.y).toBeGreaterThanOrEqual(m.y + m.height - 1);
    });
  });
}
