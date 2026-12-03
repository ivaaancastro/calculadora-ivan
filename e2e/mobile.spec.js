import { test, expect } from '@playwright/test';
import { setupApp, DETAIL_ACTIVITY_ID } from './support/mockApp.js';
import { gotoReady, swipeHorizontally } from './support/ui.js';

// Gestos y toques en un teléfono (proyecto `mobile`, 390 px con toque). spec-capa6, RF-A3.
const pathname = (page) => new URL(page.url()).pathname;
const visible = (locator) => locator.filter({ visible: true }).first();

test.beforeEach(async ({ page }) => {
  await setupApp(page, { authenticated: true });
});

test.describe('Gestos: deslizar sobre contenido desplazable no cambia de pestaña', () => {
  test('sobre una gráfica del dashboard', async ({ page }) => {
    await gotoReady(page, '/');
    const chart = page.locator('.recharts-wrapper').first();
    await chart.scrollIntoViewIfNeeded();
    await expect(chart).toBeInViewport();
    await swipeHorizontally(page, chart, -220);
    await page.waitForLoadState('networkidle');
    expect(pathname(page)).toBe('/');
  });

  test('sobre las pestañas del detalle de actividad', async ({ page }) => {
    await gotoReady(page, `/activity/${DETAIL_ACTIVITY_ID}`, '/history');
    const strip = page.locator('.hide-scrollbar').filter({ visible: true }).first();
    await strip.scrollIntoViewIfNeeded();
    await swipeHorizontally(page, strip, -220);
    await page.waitForLoadState('networkidle');
    expect(pathname(page)).toBe(`/activity/${DETAIL_ACTIVITY_ID}`);
  });

  test('control: sobre contenido normal sí cambia de pestaña', async ({ page }) => {
    await gotoReady(page, '/');
    await swipeHorizontally(page, page.locator('main').first(), -250);
    await expect.poll(() => pathname(page)).not.toBe('/');
  });
});

test.describe('Árbol visible (B8a P2)', () => {
  test('solo monta la pestaña activa; tras deslizar la nueva aparece y la anterior permanece', async ({ page }) => {
    await gotoReady(page, '/');
    const slots = page.locator('.min-w-full.shrink-0.overflow-y-auto');
    await expect(slots).toHaveCount(5);
    const filled = () => slots.evaluateAll((els) => els.map((e) => e.childElementCount > 0));
    await expect.poll(filled).toEqual([true, true, false, false, false]);
    await swipeHorizontally(page, page.locator('main').first(), -250);
    await expect.poll(() => pathname(page)).toBe('/stats');
    const state = await filled();
    expect(state[0]).toBe(true);
    expect(state[1]).toBe(true);
    expect(state[4]).toBe(false);
  });
});

test.describe('Tooltip de gráfica al tocar', () => {
  /** Índices de las gráficas de la pantalla activa (`MobileSwipePager` monta las demás fuera). */
  const activeCharts = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('.recharts-wrapper')]
        .map((el, i) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth ? i : -1;
        })
        .filter((i) => i >= 0),
    );

  // En el Dashboard, los valores del día tocado van en la leyenda de la gráfica (RF-D1), no en
  // un tooltip bajo el dedo: sin tocar no hay readout; al tocar, aparece con el día señalado.
  test('Dashboard: tocar la gráfica muestra el día señalado en la leyenda', async ({ page }) => {
    await gotoReady(page, '/');
    const readout = page.locator('[data-dash="readout"]').filter({ visible: true });
    await expect(readout).toHaveCount(0);
    const chart = visible(page.locator('[data-dash="chart"] .recharts-wrapper'));
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    await page.touchscreen.tap(box.x + box.width * 0.3, box.y + box.height * 0.5);
    await expect(readout.first()).toBeVisible();
    await expect(readout.first()).not.toHaveText(/proyección/);
  });

  for (const c of [{ name: 'Salud (Historial)', path: '/health', tab: 'Historial' }]) {
    test(`${c.name}: tocar una gráfica abre su tooltip`, async ({ page }) => {
      await gotoReady(page, c.path);
      if (c.tab) await visible(page.getByRole('button', { name: c.tab, exact: true })).click();
      await expect.poll(async () => (await activeCharts(page)).length).toBeGreaterThan(0);
      const chart = page.locator('.recharts-wrapper').nth((await activeCharts(page))[0]);
      await chart.scrollIntoViewIfNeeded();
      const box = await chart.boundingBox();
      await page.touchscreen.tap(box.x + box.width * 0.6, box.y + box.height * 0.5);
      await expect(chart.locator('.recharts-tooltip-wrapper')).toHaveCSS('visibility', 'visible');
    });
  }
});

test.describe('Evolución de forma en móvil (BUG-10)', () => {
  test('las etiquetas HOY y de proyección no se solapan', async ({ page }) => {
    await gotoReady(page, '/');
    const today = visible(page.locator('svg text', { hasText: /^HOY$/ }));
    await today.scrollIntoViewIfNeeded();
    await expect(today).toBeVisible();
    const projection = page.locator('svg [data-dash="projection-label"]').filter({ visible: true });
    if ((await projection.count()) === 0) return; // banda estrecha: la etiqueta se oculta
    const a = await today.boundingBox();
    const b = await projection.first().boundingBox();
    const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlap).toBe(false);
  });
});
