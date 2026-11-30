import { test, expect } from '@playwright/test';
import { setupApp, DETAIL_ACTIVITY_ID } from './support/mockApp.js';
import { gotoReady, horizontalOverflow, smallTouchTargets } from './support/ui.js';

// spec-detalle-actividad, RF6–RF16: cursor único, zoom y sincronía con el mapa.
const charts = (page) => page.locator('[data-detail="charts"]');
const stack = (page) => page.locator('[data-detail="stack"]');
const segment = (page) => page.locator('[data-detail="segment"]');
const cursor = (page) => page.locator('[data-detail="cursor"]');
const tickLabels = (page) => page.locator('[data-detail="tick"]').allTextContents();

/** Deja la primera pista a la vista, por debajo del mapa fijo, y devuelve su caja. */
async function firstTrack(page) {
  const track = page.locator('[data-detail="track"]').first();
  await expect(track.locator('.recharts-area-curve')).toBeAttached();
  await track.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  return track.boundingBox();
}

test.beforeEach(async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, `/activity/${DETAIL_ACTIVITY_ID}`);
});

test.describe('con ratón', () => {
  test.skip(({ isMobile }) => isMobile, 'solo escritorio');

  test('pasar mueve un único cursor y el marcador del mapa', async ({ page }) => {
    const box = await firstTrack(page);
    const paths = page.locator('[data-detail="map"] .leaflet-overlay-pane path');
    const before = await paths.count();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(cursor(page)).toContainText('km');
    await expect(page.locator('[data-detail="cursor-line"]')).toHaveCount(1);
    await expect(paths).toHaveCount(before + 2);
  });

  test('arrastrar amplía todas las gráficas y «Restablecer» o doble clic vuelven', async ({ page }) => {
    const box = await firstTrack(page);
    const y = box.y + box.height / 2;
    const full = await tickLabels(page);

    await page.mouse.click(box.x + box.width * 0.5, y);
    await expect(segment(page)).toHaveCount(0);

    const drag = async () => {
      await page.mouse.move(box.x + box.width * 0.25, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.5, y, { steps: 5 });
      await page.mouse.up();
    };
    await drag();
    await expect(segment(page)).toContainText('Tramo');
    expect(await tickLabels(page)).not.toEqual(full);
    await expect(page.locator('[data-detail="map"] path.route-segment')).toBeAttached();

    const reset = page.getByRole('button', { name: 'Restablecer' });
    expect((await reset.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await reset.click();
    await expect(segment(page)).toHaveCount(0);

    await drag();
    await expect(segment(page)).toBeVisible();
    await page.mouse.dblclick(box.x + box.width * 0.5, y);
    await expect(segment(page)).toHaveCount(0);
  });

  test('«Restablecer» sigue a la vista al recorrer las gráficas', async ({ page }) => {
    await firstTrack(page);
    await stack(page).focus();
    await page.keyboard.press('+');
    await expect(segment(page)).toBeVisible();
    for (const track of [page.locator('[data-detail="track"]').first(), page.locator('[data-detail="track"]').nth(2)]) {
      await track.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect(page.getByRole('button', { name: 'Restablecer' })).toBeInViewport({ ratio: 1 });
    }
  });

  test('con teclado: flechas, +, − y Escape', async ({ page }) => {
    await firstTrack(page);
    await stack(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(cursor(page)).toBeVisible();
    const first = await cursor(page).textContent();
    await page.keyboard.press('ArrowRight');
    await expect(cursor(page)).not.toHaveText(first);
    await page.keyboard.press('+');
    await expect(segment(page)).toBeVisible();
    await page.keyboard.press('-');
    await expect(segment(page)).toHaveCount(0);
    await page.keyboard.press('+');
    await page.keyboard.press('Escape');
    await expect(segment(page)).toHaveCount(0);
  });

  test('el eje cambia entre distancia y tiempo', async ({ page }) => {
    await firstTrack(page);
    await expect(page.locator('[data-detail="tick"]').first()).toContainText('km');
    await charts(page).getByRole('button', { name: 'Tiempo' }).click();
    await expect(page.locator('[data-detail="tick"]').first()).not.toContainText('km');
  });

  test('pasar sobre la ruta del mapa mueve el cursor de las gráficas', async ({ page }) => {
    await firstTrack(page);
    const route = page.locator('[data-detail="map"] .leaflet-overlay-pane path').nth(1);
    await expect.poll(() => route.getAttribute('d')).toMatch(/\d/);
    // Un punto de la propia línea, en coordenadas de pantalla.
    const point = () => route.evaluate((path) => {
      const p = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM());
      return { x: p.x, y: p.y };
    });
    await expect(async () => {
      const { x, y } = await point();
      await page.mouse.move(x - 2, y);
      await page.mouse.move(x, y);
      await expect(cursor(page)).toBeVisible({ timeout: 500 });
    }).toPass();
  });
});

test.describe('con el dedo', () => {
  test.skip(({ isMobile }) => !isMobile, 'solo móvil');

  /** Toques reales (CDP): cada fotograma es la lista de dedos apoyados. */
  async function gesture(page, frames) {
    const cdp = await page.context().newCDPSession(page);
    for (const [i, touches] of frames.entries()) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove',
        touchPoints: touches.map(([x, y], id) => ({ x, y, id })),
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  }
  const steps = (from, to, n = 8) => Array.from({ length: n + 1 }, (_, i) => from.map(([x, y], f) => [
    x + ((to[f][0] - x) * i) / n,
    y + ((to[f][1] - y) * i) / n,
  ]));

  test('un dedo en horizontal recorre el cursor sin desplazar la página', async ({ page }) => {
    const box = await firstTrack(page);
    const y = box.y + box.height / 2;
    const scroller = page.locator('[data-detail="analyze"]');
    const top = await scroller.evaluate((el) => el.scrollTop);
    await gesture(page, steps([[box.x + 60, y]], [[box.x + 260, y]]));
    await expect(cursor(page)).toContainText('km');
    await expect(segment(page)).toHaveCount(0);
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(top);
  });

  test('un dedo en vertical desplaza la página', async ({ page }) => {
    const box = await firstTrack(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const scroller = page.locator('[data-detail="analyze"]');
    const top = await scroller.evaluate((el) => el.scrollTop);
    await gesture(page, steps([[x, y]], [[x, y - 160]]));
    await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(top);
  });

  test('pellizcar amplía el tramo y «Restablecer» lo quita', async ({ page }) => {
    const box = await firstTrack(page);
    const y = box.y + box.height / 2;
    const mid = box.x + box.width / 2;
    await gesture(page, steps([[mid - 30, y], [mid + 30, y]], [[mid - 130, y], [mid + 130, y]]));
    await expect(segment(page)).toContainText('Tramo');
    expect(await page.evaluate(() => window.visualViewport.scale)).toBe(1);

    // El centro del botón recibe el toque: nada lo tapa.
    const reset = page.getByRole('button', { name: 'Restablecer' });
    await expect.poll(() => reset.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).toBe(true);
    await expect(reset).toBeInViewport({ ratio: 1 });
    await reset.tap();
    await expect(segment(page)).toHaveCount(0);
  });

  test('en el mapa, arrastrar sobre la ruta la recorre y fuera de ella lo desplaza', async ({ page }) => {
    const map = page.locator('[data-detail="map"] .leaflet-container');
    const route = map.locator('.leaflet-overlay-pane path').nth(1);
    await expect.poll(() => route.getAttribute('d')).toMatch(/\d/);
    const at = (share) => route.evaluate((path, k) => {
      const p = path.getPointAtLength(path.getTotalLength() * k).matrixTransform(path.getScreenCTM());
      return [p.x, p.y];
    }, share);
    const shift = () => map.locator('.leaflet-map-pane').evaluate((el) => el.style.transform);
    // Leaflet reencuadra al montarse: esperar a que la ruta se quede quieta.
    await expect(async () => {
      const first = await at(0.5);
      await expect.poll(() => at(0.5), { timeout: 600 }).toEqual(first);
      await gesture(page, [[first]]);
      await expect(cursor(page)).toBeVisible({ timeout: 500 });
    }).toPass();

    const still = await shift();
    const start = await at(0.5);
    const before = await cursor(page).textContent();
    await gesture(page, steps([start], [await at(0.7)]));
    await expect(cursor(page)).not.toHaveText(before);
    expect(await shift()).toBe(still);

    const box = await map.boundingBox();
    const from = [box.x + 40, box.y + box.height - 50];
    await gesture(page, steps([from], [[from[0] + 80, from[1] - 40]]));
    await expect.poll(shift).not.toBe(still);
  });

  test('sin desbordamiento y con objetivos de 44 px al ampliar', async ({ page }) => {
    await firstTrack(page);
    await stack(page).focus();
    await page.keyboard.press('+');
    await expect(segment(page)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    expect(await smallTouchTargets(page)).toEqual([]);
  });
});
