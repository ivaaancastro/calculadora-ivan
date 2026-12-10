import { test, expect } from '@playwright/test';
import { setupApp, mockNetwork, MOCK_ACTIVITIES } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';
import { duplicatedMetrics } from './support/metrics.js';

// Rendimiento (spec Capa 6, RF-D7 / D9): resumen fijo arriba y pestañas Carga · Potencia ·
// Carrera · Volumen, accesibles con teclado; cada pestaña muestra solo sus tarjetas y ninguna
// repite una cifra del resumen (RF-D1).
const TABS = [
  { name: 'Carga', cards: ['balance', 'thresholds'] },
  { name: 'Potencia', cards: ['mmp'] },
  { name: 'Carrera', cards: ['vo2', 'race'] },
  { name: 'Volumen', cards: ['volume', 'focus'] },
];

test.beforeEach(async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/stats');
});

test('pestañas: cada una muestra solo sus tarjetas, sin cifras repetidas', async ({ page }) => {
  const tablist = page.getByRole('tablist', { name: 'Secciones de Rendimiento' });
  const hero = page.locator('[data-stats="hero"]:visible');
  for (const tab of TABS) {
    await tablist.getByRole('tab', { name: tab.name }).click();
    await expect(tablist.getByRole('tab', { name: tab.name })).toHaveAttribute('aria-selected', 'true');
    const panel = page.getByRole('tabpanel', { name: tab.name });
    for (const id of tab.cards) await expect(panel.locator(`[data-card="${id}"]`)).toBeVisible();
    await expect(hero).toBeVisible();
    expect(await duplicatedMetrics(page), `cifra repetida en ${tab.name}`).toEqual({});
  }
});

test('teclado: las flechas cambian de pestaña y la URL la recuerda', async ({ page }) => {
  const carga = page.getByRole('tab', { name: 'Carga' });
  await carga.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Potencia' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Potencia' })).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/tab=potencia/);
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Volumen' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Carga' })).toHaveAttribute('aria-selected', 'true');
});

test('sin datos de potencia: EmptyState con acción, sin ceros falsos', async ({ page }) => {
  // Los streams simulados van por id: con ids nuevos, ninguna actividad tiene vatios.
  await mockNetwork(page, { activities: MOCK_ACTIVITIES.map((a) => ({ ...a, id: `sin-streams-${a.id}` })) });
  await gotoReady(page, '/stats?tab=potencia');
  const empty = page.locator('[data-card="power-profile"][data-empty="true"]:visible');
  await expect(empty).toBeVisible();
  await expect(empty.getByRole('button')).toBeVisible();
  await expect(page.getByRole('tabpanel')).not.toContainText(/(^|\s)(--|0,00)(\s|$)/);
});

// Distribución de carga (spec B1, RF-15 a RF-19 y CA-5).
test('distribución de carga: tres categorías que suman la carga y rango de 7, 28 o 90 días', async ({ page }) => {
  const card = page.locator('[data-card="balance"]').filter({ visible: true });
  await expect(card.getByRole('heading', { name: 'Distribución de carga' })).toBeVisible();
  await expect(card.getByRole('button', { name: '28D' })).toHaveAttribute('aria-pressed', 'true');
  await expect(card.locator('[data-load="category"]')).toHaveCount(3);
  const numbers = async (locator) => (await locator.allInnerTexts()).map((t) => Number(t.match(/\d+/)[0]));
  for (const range of ['7D', '28D', '90D']) {
    await card.getByRole('button', { name: range }).click();
    await expect(card.getByRole('button', { name: range })).toHaveAttribute('aria-pressed', 'true');
    const parts = await numbers(card.locator('[data-load="value"]'));
    const [total] = await numbers(card.locator('[data-load="total"]'));
    expect(parts.reduce((a, b) => a + b, 0), `suma en ${range}`).toBe(total);
  }
  await expect(card.locator('[data-load="note"]')).toContainText('Garmin');
  await expect(card.locator('[data-load="note"]')).toContainText(/estimadas? con la FC media/);
});

test('volumen: la tarjeta de foco solo muestra horas por zona', async ({ page }) => {
  await gotoReady(page, '/stats?tab=volumen');
  const card = page.locator('[data-card="focus"]').filter({ visible: true });
  await expect(card.getByRole('heading', { name: 'Horas por zona' })).toBeVisible();
  await expect(card).not.toContainText('%');
});

// La página se adapta a los deportes y datos de cada persona (spec-b7, RF-2 y RF-3).
const tabNames = (page) => page.getByRole('tablist', { name: 'Secciones de Rendimiento' }).getByRole('tab').allInnerTexts();

test('solo carrera: sin Potencia ni FTP, y el enlace a la pestaña oculta lleva a Carga', async ({ page }) => {
  await mockNetwork(page, { activities: MOCK_ACTIVITIES.filter((a) => a.type === 'Run') });
  await gotoReady(page, '/stats?tab=potencia');
  await expect(page).toHaveURL(/\/stats$/);
  await expect(page.getByRole('tab', { name: 'Carga' })).toHaveAttribute('aria-selected', 'true');
  expect(await tabNames(page)).toEqual(['Carga', 'Carrera', 'Volumen']);
  await expect(page.getByRole('tabpanel')).not.toContainText(/FTP|W\/kg/);
});

test('bici sin potenciómetro: sin Potencia; récords y VO₂max al final de Carga', async ({ page }) => {
  const powerMeterRequests = [];
  await mockNetwork(page, { activities: MOCK_ACTIVITIES.filter((a) => a.type === 'Ride'), noPowerMeter: true, powerMeterRequests });
  await gotoReady(page, '/stats');
  await expect(page.getByRole('tab')).toHaveText(['Carga', 'Volumen']);
  const panel = page.getByRole('tabpanel', { name: 'Carga' });
  for (const id of ['balance', 'thresholds', 'vo2', 'mmp']) await expect(panel.locator(`[data-card="${id}"]`)).toBeVisible();
  await expect(panel.locator('[data-card="mmp"]').getByRole('button', { name: 'Potencia', exact: true })).toHaveCount(0);
  // La eficiencia sale de la velocidad: los vatios estimados no aparecen.
  await expect(panel.getByText('Velocidad / FC')).toBeVisible();
  await expect(panel.getByText('Potencia / FC')).toHaveCount(0);
  // Como mucho una consulta, y solo pide un id.
  expect(powerMeterRequests.length).toBeLessThanOrEqual(1);
  for (const url of powerMeterRequests) expect(new URL(url).search).toContain('select=id&');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel.locator('[data-card="mmp"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

// fix/ui-menores PR 3: sin recortes a 320 px y héroe sin hueco a 1440 px (medidas de DOM, sin capturas).
test('a 320 px las pestañas caben y el nombre truncado no se parte', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const tabs = page.locator('[data-stats="tabs"]');
  await expect(tabs).toBeVisible();
  const m = await tabs.evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth }));
  expect(m.scroll, JSON.stringify(m)).toBeLessThanOrEqual(m.client);
  const wrapped = await page.evaluate(() => [...document.querySelectorAll('p.truncate')]
    .filter((p) => p.offsetParent && getComputedStyle(p).whiteSpace !== 'nowrap').length);
  expect(wrapped).toBe(0);
});

test('a 1440 px el héroe pone «Carga 7 d» junto a la cifra y mide poco', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hero = page.locator('[data-stats="hero"]:visible');
  await expect(hero).toBeVisible();
  const [h, f, k] = await Promise.all([
    hero.boundingBox(),
    hero.locator('[data-hero="figure"]').boundingBox(),
    hero.locator('[data-stats="kpis"]').boundingBox(),
  ]);
  expect(k.x, 'KPI a la derecha de la cifra').toBeGreaterThan(f.x + f.width);
  expect(h.height, 'alto del héroe').toBeLessThan(200);
});
