import { test, expect } from '@playwright/test';
import { setupApp, mockNetwork, MOCK_ACTIVITIES } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

// Spec B7, RF-5: los resúmenes por deporte caben en su sitio con varios deportes y cifras grandes.
const week = ['2026-06-08', '2026-06-09', '2026-06-10', '2026-06-11'];
const extra = [
  { type: 'WeightTraining', duration: 40, distance: 0 },
  { type: 'Swim', duration: 95, distance: 4200 },
  { type: 'Walk', duration: 130, distance: 11800 },
  { type: 'Ride', duration: 420, distance: 212000 },
].map((a, i) => ({ ...MOCK_ACTIVITIES[0], ...a, id: `x-${i}`, name: 'Extra', date: week[i], tss: 150 }));

const open = async (page, path, width) => {
  await page.setViewportSize({ width, height: 900 });
  await setupApp(page, { authenticated: true });
  await mockNetwork(page, { activities: [...MOCK_ACTIVITIES, ...extra] });
  await gotoReady(page, path);
};

/** Elementos que se salen de su caja o parten una cifra en dos líneas. */
const broken = (locator, oneLine) => locator.evaluateAll((els, single) => els
  .filter((el) => el.offsetParent)
  .filter((el) => el.scrollWidth > el.clientWidth + 1
    || (single && el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).lineHeight) * 1.5))
  .map((el) => el.textContent), oneLine);

const widths = (project) => (project === 'mobile' ? [390] : [1024, 1280, 1440]);

test('Historial: la cabecera de semana cabe en una línea y no recorta la fecha', async ({ page }, info) => {
  for (const width of widths(info.project.name)) {
    await open(page, '/history', width);
    const header = page.locator('[data-history="week"]').filter({ visible: true });
    await expect(header.first()).toContainText('Carga');
    expect(await broken(header, false), `${width}px`).toEqual([]);
    expect(await broken(header.locator(':scope > span:first-child'), false), `${width}px`).toEqual([]);
    expect(await broken(header.locator('li, span.whitespace-nowrap'), true), `${width}px`).toEqual([]);
    expect(await broken(page.locator('[data-history="summary"]'), false), `${width}px`).toEqual([]);
  }
});

test('Calendario: «Carga N» no se parte y la semana cabe en su columna', async ({ page }, info) => {
  for (const width of widths(info.project.name)) {
    await open(page, '/calendar', width);
    await expect(page.locator('[data-cal="act"]').filter({ visible: true }).first()).toBeVisible();
    const loads = page.locator('[data-cal="act"] span, [data-cal="week-done"] div').filter({ hasText: /^Carga \d+$/ });
    expect(await broken(loads, false), `${width}px`).toEqual([]);
    const lines = await loads.evaluateAll((els) => els.filter((el) => el.offsetParent).map((el) => el.getClientRects().length));
    expect(lines.every((n) => n === 1), `${width}px`).toBe(true);
    const cells = page.locator('[data-cal="week-panel"], [data-cal="week-chip"], [data-cal="day"]');
    expect(await broken(cells, false), `${width}px`).toEqual([]);
    expect(await broken(page.locator('[data-cal="week-panel"] li'), false), `${width}px`).toEqual([]);
  }
});

test('Dashboard: el pie del periodo da la distancia de cada deporte, sin sumarlas', async ({ page }) => {
  await open(page, '/', page.viewportSize().width);
  const totals = page.locator('[data-dash="period-totals"]').filter({ visible: true });
  await expect(totals.locator('[data-sport-split] li')).toHaveCount(4);
  await expect(totals.getByText('Distancia', { exact: true })).toHaveCount(0);
  expect(await broken(totals.locator('li'), true)).toEqual([]);
  expect(await broken(totals, false)).toEqual([]);
});

test('Calendario: las cifras del mes no parten el tiempo', async ({ page }, info) => {
  for (const width of widths(info.project.name)) {
    await open(page, '/calendar', width);
    const times = page.locator('[data-cal="kpi"]').filter({ visible: true }).first().getByText(/^\d+h( \d+m)?$/);
    await expect(times.first()).toBeVisible();
    // El total y el del mes anterior, cada uno en una línea.
    for (const time of await times.all()) {
      expect(await time.evaluate((el) => el.getClientRects().length), `${width}px`).toBe(1);
    }
    expect(await broken(page.locator('[data-cal="kpi"]'), false), `${width}px`).toEqual([]);
  }
});
