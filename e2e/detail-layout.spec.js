import { test, expect } from '@playwright/test';
import { setupApp, DETAIL_ACTIVITY_ID, MOCK_ACTIVITIES } from './support/mockApp.js';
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

// Móvil en horizontal: sin altura para fijar el mapa, que si no taparía las gráficas.
test.describe('Detalle: disposición (móvil en horizontal)', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('el mapa no se queda fijo y las gráficas se ven', async ({ page }) => {
    await setupApp(page, { authenticated: true });
    await open(page);
    const track = page.locator('[data-detail="track"]').nth(2);
    await track.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(page.locator('[data-detail="map"]')).toHaveCSS('position', 'static');
    // El centro de la pista no está tapado por nada.
    await expect
      .poll(() => track.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }))
      .toBe(true);
    expect(await horizontalOverflow(page)).toBe(0);
  });
});

// Las cifras del héroe: separador recto, margen a cada lado y valores enteros.
for (const [name, width, height, gap] of [['escritorio', 1440, 900, 16], ['móvil', 390, 844, 8], ['móvil estrecho', 360, 780, 8]]) {
  test.describe(`Detalle: cifras principales (${name})`, () => {
    test.use({ viewport: { width, height } });

    test('separador recto, con margen y sin valores cortados', async ({ page }) => {
      const activities = MOCK_ACTIVITIES.map((a) => (a.id === DETAIL_ACTIVITY_ID ? { ...a, duration: 765 } : a));
      await setupApp(page, { authenticated: true, state: { activities } });
      await open(page);
      await expect(page.locator('[data-detail="figure"]').filter({ hasText: '12h 45m' })).toBeVisible();
      const figures = await page.locator('[data-detail="figures"]').evaluate((grid) =>
        [...grid.children].map((cell) => {
          const style = getComputedStyle(cell);
          const value = cell.querySelector('.tabular-nums');
          return {
            radius: parseFloat(style.borderTopLeftRadius),
            border: parseFloat(style.borderLeftWidth),
            left: parseFloat(style.paddingLeft),
            cut: value.scrollWidth > value.clientWidth,
            fit: `${value.textContent} ${value.scrollWidth}/${value.clientWidth} ${getComputedStyle(value).fontSize} inter=${document.fonts.check('700 16px Inter')}`,
          };
        }));
      expect(figures).toHaveLength(3);
      for (const [i, f] of figures.entries()) {
        expect(f.radius).toBe(0);
        expect(f.border).toBe(i === 0 ? 0 : 1);
        expect(f.left).toBe(i === 0 ? 0 : gap);
        expect(f.cut, f.fit).toBe(false);
      }
    });
  });
}
