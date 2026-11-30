import { test, expect } from '@playwright/test';
import { setupApp } from './support/mockApp.js';
import { gotoReady, horizontalOverflow, swipeHorizontally } from './support/ui.js';

// Mapa de carga del Calendario (spec-b4-calendario-heatmap). Corre en escritorio y en móvil.
const map = (page) => page.locator('[data-chart="heatmap"]').filter({ visible: true }).first();
const tooltip = (page) => map(page).locator('[data-heat="tooltip"]');

test.beforeEach(async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/calendar');
});

test('tiene unidad, meses, días y escala en números', async ({ page }) => {
  await expect(map(page)).toContainText('Carga diaria');
  await expect(map(page).locator('[data-heat="month"]')).toHaveText(['Mar', 'Abr', 'May', 'Jun']);
  await expect(map(page).locator('[data-heat="weekday"]')).toHaveText(['Lun', 'Mié', 'Vie']);
  await expect(map(page).locator('[data-chart="heatmap-legend"] li')).toHaveText(
    ['Sin sesión', '1–49', '50–99', '100–149', '150 o más'],
  );
  await expect(page.getByRole('button', { name: 'Forma', exact: true })).toHaveCount(0);
  await expect(page.locator('[data-cal="date"]').filter({ visible: true, hasText: '13' }).first()).toContainText('Sáb');
});

// Primera columna, penúltima y hoy (la última): el detalle no se sale de la tarjeta ni tapa las barras.
for (const day of ['2026-03-02', '2026-06-13', '2026-06-15']) {
  test(`el detalle del ${day} se ve entero`, async ({ page, isMobile }) => {
    const cell = map(page).locator(`[data-day="${day}"]`);
    await cell.scrollIntoViewIfNeeded();
    if (isMobile) await cell.tap();
    else await cell.hover();
    await expect(tooltip(page)).toContainText(/(Carga \d|Sin carga|Sin actividad)/);
    const problems = await tooltip(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      const nav = document.querySelector('nav.glass-nav').getBoundingClientRect();
      const dock = document.querySelector('[data-shell="dock"]')?.getBoundingClientRect();
      const floor = dock?.height ? dock.top : innerHeight;
      // La tarjeta recorta lo que sobresale (`overflow-hidden`).
      const card = el.closest('[data-cal="root"]').getBoundingClientRect();
      return r.left >= card.left && r.right <= card.right && r.top >= card.top
        && r.left >= 0 && r.right <= innerWidth && r.top >= nav.bottom && r.bottom <= floor
        ? [] : [`${[r.left, r.top, r.right, r.bottom].map(Math.round)}`];
    });
    expect(problems).toEqual([]);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
}

test('en táctil, tocar fuera cierra el detalle y el mapa mide al menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el proyecto móvil');
  await map(page).locator('[data-day="2026-06-13"]').tap();
  await expect(tooltip(page)).toBeVisible();
  expect((await map(page).getByRole('group').boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.locator('[data-cal="sentence"]').filter({ visible: true }).first().tap();
  await expect(tooltip(page)).toHaveCount(0);
});

test('arrastrar el dedo recorre los días sin cambiar de pestaña', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el proyecto móvil');
  const grid = map(page).getByRole('group');
  await grid.scrollIntoViewIfNeeded();
  const left = () => grid.boundingBox().then((b) => b.x);
  const before = await left();
  // Hacia la izquierda, que en el resto de la pantalla lleva a Salud.
  await swipeHorizontally(page, grid, -170);
  await expect(tooltip(page)).toBeVisible();
  // El día señalado sigue al dedo hasta donde termina (el gesto acaba 85 px a la izquierda del centro).
  const box = await grid.boundingBox();
  const end = Math.min(Math.max(box.x + box.width / 2 + 85, 100), 290) - 170;
  const mark = await map(page).locator('[data-selected]').boundingBox();
  expect(Math.abs(mark.x + mark.width / 2 - end)).toBeLessThanOrEqual(12);
  await expect.poll(left).toBe(before);
  await expect(page).toHaveURL(/\/calendar$/);
});

// El 25 de mayo de 2026 junio empieza en la última columna.
test('el mes de la última columna se ve entero', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-01T12:00:00Z'));
  await gotoReady(page, '/calendar');
  const label = map(page).locator('[data-heat="month"]').last();
  await expect(label).toHaveText('Jun');
  const overflow = await label.evaluate((el) =>
    el.getBoundingClientRect().right - el.ownerSVGElement.getBoundingClientRect().right);
  expect(overflow).toBeLessThanOrEqual(0.5);
});

test('la explicación se abre desde el «?»', async ({ page }) => {
  await map(page).getByRole('button', { name: 'Más información sobre la carga diaria' }).click();
  await expect(page.locator('[data-info-popover] [role="dialog"]')).toContainText('TSS');
});
