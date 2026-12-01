import { test, expect } from '@playwright/test';
import { setupApp, DETAIL_ACTIVITY_ID } from './support/mockApp.js';
import { gotoReady, horizontalOverflow, smallTouchTargets } from './support/ui.js';

// El popover único de información (spec-popovers-info, CA): no mueve la página, no se sale de la
// pantalla y se maneja con teclado y con el dedo. Corre en escritorio y en móvil.
const SCREENS = [
  {
    name: 'rendimiento («?»)',
    open: async (page) => {
      await gotoReady(page, '/stats');
      await page.getByRole('tab', { name: 'Potencia' }).filter({ visible: true }).first().click();
    },
    // La tarjeta se nombra: las demás pueden montarse después y cambiar cuál es «el último».
    trigger: 'button[aria-label="Más información sobre los récords"]',
  },
  {
    name: 'detalle (cifra)',
    open: (page) => gotoReady(page, `/activity/${DETAIL_ACTIVITY_ID}`, '/history'),
    trigger: '[data-detail="stats"] [data-info-trigger]',
  },
];

const triggerOf = (page, screen) => page.locator(screen.trigger).filter({ visible: true }).last();
const panelOf = (page) => page.locator('[data-info-popover] [role="dialog"]');

/** Tamaño desplazable del documento y caja del disparador: nada de esto puede cambiar al abrir. */
const geometry = (trigger) =>
  trigger.evaluate((el) => {
    const d = document.documentElement;
    const r = el.getBoundingClientRect();
    return [d.scrollWidth, d.scrollHeight, r.x, r.y, r.width, r.height].map(Math.round);
  });

/** Entero dentro de la ventana y por encima de todo en sus cuatro esquinas interiores. */
async function expectFloating(page) {
  await expect(panelOf(page)).toBeVisible();
  const problems = await panelOf(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const out = [];
    if (r.left < 8 - 0.5 || r.right > innerWidth - 8 + 0.5 || r.top < 0 || r.bottom > innerHeight) {
      out.push(`fuera de pantalla: ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    }
    for (const [x, y] of [[r.left + 12, r.top + 12], [r.right - 12, r.bottom - 12]]) {
      if (!el.contains(document.elementFromPoint(x, y))) out.push(`tapado en ${Math.round(x)},${Math.round(y)}`);
    }
    return out;
  });
  expect(problems).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await setupApp(page, { authenticated: true });
});

for (const screen of SCREENS) {
  test.describe(`Popover de información · ${screen.name}`, () => {
    test('flota sin mover la página y dentro de la pantalla', async ({ page }) => {
      await screen.open(page);
      const trigger = triggerOf(page, screen);
      await trigger.scrollIntoViewIfNeeded();
      const before = await geometry(trigger);
      await trigger.click();
      await expectFloating(page);
      expect(await geometry(trigger)).toEqual(before);
      expect(await horizontalOverflow(page)).toBe(0);
      await trigger.click();
      await expect(panelOf(page)).toHaveCount(0);
      expect(await geometry(trigger)).toEqual(before);
    });

    test('teclado: Enter abre con el foco dentro y Escape lo devuelve', async ({ page }) => {
      await screen.open(page);
      const trigger = triggerOf(page, screen);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(panelOf(page)).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(panelOf(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    });

    test('tocar o hacer clic fuera lo cierra', async ({ page }) => {
      await screen.open(page);
      await triggerOf(page, screen).click();
      await expect(panelOf(page)).toBeVisible();
      // Esquina de la cabecera: fuera del panel y sin controles.
      await page.mouse.click(2, 2);
      await expect(panelOf(page)).toHaveCount(0);
    });
  });
}

test('detalle: una cifra pegada al borde inferior también se abre (no hay barra inferior)', async ({ page }) => {
  await SCREENS[1].open(page);
  const trigger = triggerOf(page, SCREENS[1]);
  await trigger.scrollIntoViewIfNeeded();
  // La ventana acaba justo bajo la fila: donde otras pantallas tienen la barra inferior.
  const { y, height } = await trigger.boundingBox();
  await page.setViewportSize({ width: page.viewportSize().width, height: Math.ceil(y + height) + 4 });
  await trigger.click();
  await expectFloating(page);
});

test('con barra inferior, el panel queda por encima de ella', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'la barra inferior solo existe en móvil');
  await SCREENS[0].open(page);
  const trigger = triggerOf(page, SCREENS[0]);
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await expect(panelOf(page)).toBeVisible();
  const dock = await page.locator('[data-shell="dock"]').boundingBox();
  const panel = await panelOf(page).boundingBox();
  expect(panel.y + panel.height).toBeLessThanOrEqual(dock.y);
});

test('en táctil, todos los disparadores miden al menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el proyecto móvil');
  for (const screen of SCREENS) {
    await screen.open(page);
    await expect(triggerOf(page, screen)).toBeVisible();
    const small = (await smallTouchTargets(page)).filter((t) => /Más información/.test(t.control));
    expect(small, screen.name).toEqual([]);
  }
});

test('calendario: las cifras de la semana abren un solo popover con los tres nombres', async ({ page, isMobile }) => {
  test.skip(isMobile, 'el resumen semanal solo existe desde 1024 px');
  await gotoReady(page, '/calendar');
  const trigger = page.locator('[data-cal="week-panel"] [data-info-trigger]').filter({ visible: true }).first();
  await trigger.click();
  await expectFloating(page);
  for (const name of ['Fitness (CTL)', 'Fatiga (ATL)', 'Forma (TSB)']) {
    await expect(panelOf(page)).toContainText(name);
  }
});
