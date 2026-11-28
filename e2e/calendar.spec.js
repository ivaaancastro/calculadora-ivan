import { test, expect } from '@playwright/test';
import { setupApp } from './support/mockApp.js';
import { gotoReady, horizontalOverflow } from './support/ui.js';

// Mapa de carga del Calendario (spec-b4-calendario-heatmap). Corre en escritorio y en móvil.
const map = (page) => page.locator('[data-chart="heatmap"]').filter({ visible: true }).first();
const tooltip = (page) => map(page).locator('[data-heat="tooltip"]');

test.beforeEach(async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/calendar');
});

test('tiene unidad, meses, días y escala en números', async ({ page }) => {
  await expect(map(page)).toContainText('Carga diaria · TSS');
  await expect(map(page).locator('[data-heat="month"]')).toHaveText(['Mar', 'Abr', 'May', 'Jun']);
  await expect(map(page).locator('[data-heat="weekday"]')).toHaveText(['Lun', 'Mié', 'Vie']);
  await expect(map(page).locator('[data-chart="heatmap-legend"] li')).toHaveText(
    ['Sin sesión', '1–49', '50–99', '100–149', '150 o más'],
  );
  await expect(page.getByRole('button', { name: 'Forma', exact: true })).toHaveCount(0);
  await expect(page.locator('[data-cal="date"]').filter({ visible: true, hasText: '13' }).first()).toContainText('Sáb');
});

// La primera y la última semana: el detalle no se sale por ningún lado ni tapa las barras.
for (const day of ['2026-03-02', '2026-06-13']) {
  test(`el detalle del ${day} se ve entero`, async ({ page, isMobile }) => {
    const cell = map(page).locator(`[data-day="${day}"]`);
    await cell.scrollIntoViewIfNeeded();
    if (isMobile) await cell.tap();
    else await cell.hover();
    await expect(tooltip(page)).toContainText(/(TSS|Sin actividad)/);
    const problems = await tooltip(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      const nav = document.querySelector('nav.glass-nav').getBoundingClientRect();
      const dock = document.querySelector('[data-shell="dock"]')?.getBoundingClientRect();
      const floor = dock?.height ? dock.top : innerHeight;
      return r.left >= 0 && r.right <= innerWidth && r.top >= nav.bottom && r.bottom <= floor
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

test('la explicación se abre desde el «?»', async ({ page }) => {
  await map(page).getByRole('button', { name: 'Más información sobre la carga diaria' }).click();
  await expect(page.locator('[data-info-popover] [role="dialog"]')).toContainText('TSS');
});
