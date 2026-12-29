import { test, expect } from '@playwright/test';
import { setupApp } from './support/mockApp.js';
import {
  SCREENS,
  openScreen,
  gotoReady,
  horizontalOverflow,
  coveredByFixedBars,
  overlappingBlocks,
  smallTouchTargets,
} from './support/ui.js';

// Red de seguridad de maquetación en DOM (spec-capa6, RF-A3), sin capturas. Corre en los
// proyectos `desktop` (1440 px) y `mobile` (390 px, con toque).
const isMobile = (page) => (page.viewportSize()?.width ?? 0) < 768;

// Controles pequeños conocidos, con el PR del plan de la Capa 6 que los corrige. Al corregirlos,
// se quitan de aquí: la prueba falla si uno de la lista ya no aparece (así la lista no se pudre).
const PENDING_SMALL = {
};

for (const screen of SCREENS) {
  test.describe(`Layout · ${screen.name}`, () => {
    test.beforeEach(async ({ page }) => {
      await setupApp(page, { authenticated: screen.auth });
      await openScreen(page, screen);
    });

    test('sin desbordamiento horizontal de la página', async ({ page }) => {
      expect(await horizontalOverflow(page)).toBe(0);
    });

    // La barra inferior móvil es flotante por diseño: solo se vigilan las barras ancladas arriba.
    test('ninguna barra fija tapa contenido al cargar', async ({ page }) => {
      expect(await coveredByFixedBars(page, 'top')).toEqual([]);
    });

    test('ningún bloque se solapa con otro', async ({ page }) => {
      expect(await overlappingBlocks(page)).toEqual([]);
    });

    test('objetivos táctiles de al menos 44 px en móvil', async ({ page }) => {
      test.skip(!isMobile(page), 'Solo en móvil');
      const pending = PENDING_SMALL[screen.name] ?? [];
      const found = [...new Set((await smallTouchTargets(page, 44)).map((c) => c.control))];
      expect(found.filter((c) => !pending.includes(c))).toEqual([]);
      expect(pending.filter((c) => !found.includes(c)), 'ya corregido: quítalo de PENDING_SMALL').toEqual([]);
    });
  });
}

// --- Shell: cabecera y barra inferior leen su alto y su capa de tokens.css -------------------
const zIndexOf = (page, selector) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    return el ? getComputedStyle(el).zIndex : null;
  }, selector);

const heightOf = (page, selector) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    return el ? Math.round(el.getBoundingClientRect().height) : null;
  }, selector);

// Resuelve el token a píxeles reales (admite rem y calc con env()).
const varPx = (page, name) =>
  page.evaluate((n) => {
    const probe = document.createElement('div');
    probe.style.cssText = `position:absolute;visibility:hidden;height:var(${n});width:0`;
    document.body.appendChild(probe);
    const value = probe.getBoundingClientRect().height;
    probe.remove();
    return value;
  }, name);

const BOTTOM_NAV = 'nav[aria-label="Navegación móvil flotante estilo Apple"]';

test.describe('Shell', () => {
  test.beforeEach(async ({ page }) => {
    await setupApp(page, { authenticated: true });
    await gotoReady(page, '/');
  });

  test('la cabecera mide --nav-h-total y usa la capa --z-nav', async ({ page }) => {
    await expect(page.locator('nav.glass-nav').first()).toBeVisible();
    expect(await heightOf(page, 'nav.glass-nav')).toBe(Math.round(await varPx(page, '--nav-h-total')));
    expect(await zIndexOf(page, 'nav.glass-nav')).toBe('30');
  });

  test('la barra inferior solo existe en móvil, con --z-nav-menu y la reserva del pager', async ({ page }) => {
    const bottomNav = page.locator(BOTTOM_NAV);
    if (!isMobile(page)) {
      await expect(bottomNav).toBeHidden();
      return;
    }
    await expect(bottomNav).toBeVisible();
    expect(await zIndexOf(page, BOTTOM_NAV)).toBe('40');
    const pager = '.min-w-full.shrink-0.overflow-y-auto';
    const navH = Math.round(await varPx(page, '--nav-h-total'));
    expect(await heightOf(page, pager)).toBe((page.viewportSize()?.height ?? 0) - navH);
    const reserve = Math.round(await varPx(page, '--bottom-nav-reserve'));
    const padding = await page.evaluate(
      (s) => Math.round(parseFloat(getComputedStyle(document.querySelector(s)).paddingBottom)),
      pager,
    );
    expect(padding).toBe(reserve);
    // Cabe entera, con toques de 44 px, también en los teléfonos estrechos.
    for (const width of [390, 375, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await expect
        .poll(
          () =>
            bottomNav.evaluate((nav) =>
              [...nav.querySelectorAll('a')]
                .map((a) => ({ name: a.textContent || a.getAttribute('aria-label'), r: a.getBoundingClientRect() }))
                .filter(({ r }) => r.left < 0 || r.right > innerWidth || r.width < 44 || r.height < 44)
                .map(({ name }) => name),
            ),
          { message: `barra inferior a ${width} px` },
        )
        .toEqual([]);
    }
  });

  test('la cabecera no lleva utilidades ni acciones destructivas', async ({ page }) => {
    for (const title of ['Importar CSV', 'Añadir Manual', 'Borrar DB', 'Cerrar Sesión', 'Cerrar sesión']) {
      await expect(page.locator(`nav.glass-nav [title="${title}"]`)).toHaveCount(0);
    }
  });

  test('cerrar sesión existe en un solo sitio: el menú', async ({ page }) => {
    const logout = page.getByRole('button', { name: /^cerrar sesi[oó]n$/i });
    await expect(logout).toHaveCount(0);
    await page.getByRole('button', { name: 'Menú de configuración y perfil' }).click();
    await expect(logout).toHaveCount(1);
    await expect(logout).toBeVisible();
  });

  test('el tema cambia, se guarda y sobrevive a la navegación', async ({ page }) => {
    const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
    const before = await isDark();
    await page.getByRole('button', { name: 'Cambiar tema' }).click();
    await expect.poll(isDark).toBe(!before);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(before ? 'light' : 'dark');
    await page.goto('/calendar');
    await expect.poll(isDark).toBe(!before);
  });

  test('borrar actividades vive en Ajustes y pide confirmación', async ({ page }) => {
    await page.goto('/profile?section=security');
    const button = page.getByRole('button', { name: 'Borrar Actividades' });
    await expect(button).toBeVisible();
    let message = '';
    page.once('dialog', async (dialog) => {
      message = dialog.message();
      await dialog.dismiss();
    });
    await button.click();
    await expect.poll(() => message).toMatch(/borrar TODAS tus actividades/i);
    await expect(button).toBeVisible();
  });
});

test.describe('Tema del sistema', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await setupApp(page, { authenticated: true, theme: null });
    await gotoReady(page, '/profile?section=general');
  });

  const isDark = (page) => () => page.evaluate(() => document.documentElement.classList.contains('dark'));
  const stored = (page) => page.evaluate(() => localStorage.getItem('theme'));
  const themeColor = (page) => page.locator('meta[name="theme-color"]');

  test('sigue al sistema en vivo, también la barra y los controles nativos', async ({ page }) => {
    await expect(themeColor(page)).toHaveAttribute('content', 'rgb(242, 242, 247)');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(isDark(page)).toBe(true);
    await expect(themeColor(page)).toHaveAttribute('content', 'rgb(0, 0, 0)');
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
    expect(await stored(page)).toBeNull();
  });

  test('Ajustes fija el tema, lo recuerda y vuelve a Sistema', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Tema' });
    for (const option of await group.getByRole('button').all()) {
      expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await group.getByRole('button', { name: 'Oscuro' }).click();
    await expect.poll(isDark(page)).toBe(true);
    await page.reload();
    await expect(group.getByRole('button', { name: 'Oscuro' })).toHaveAttribute('aria-pressed', 'true');
    expect(await isDark(page)()).toBe(true);
    await group.getByRole('button', { name: 'Sistema' }).click();
    await expect.poll(isDark(page)).toBe(false);
    expect(await stored(page)).toBeNull();
    expect(await horizontalOverflow(page)).toBe(0);
  });

  test('dos toques en el interruptor dejan la preferencia en Sistema', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Cambiar tema' });
    await toggle.click();
    await expect.poll(() => stored(page)).toBe('dark');
    await toggle.click();
    await expect.poll(() => stored(page)).toBeNull();
  });
});

test('cabecera a 320 px: marca, acciones y avatar caben y se pueden tocar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await setupApp(page, { authenticated: true });
  await page.goto('/');

  const nav = page.locator('nav').first();
  const targets = [
    nav.getByRole('link', { name: 'Forma' }),
    nav.getByRole('button', { name: 'Cambiar tema' }),
    nav.getByRole('button', { name: 'Menú de configuración y perfil' }),
  ];
  let previousRight = 0;
  for (const target of targets) {
    await expect(target).toBeVisible();
    // boundingBox da null mientras el nodo se vuelve a montar (la sesión llega tras el primer pintado)
    await expect.poll(async () => (await target.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(44);
    const box = await target.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(previousRight);
    previousRight = box.x + box.width;
  }
  expect(previousRight).toBeLessThanOrEqual(320);

  await targets[2].click();
  const logout = page.getByRole('button', { name: 'Cerrar Sesión' });
  await expect(logout).toBeVisible();
  const menu = await logout.boundingBox();
  expect(menu.x).toBeGreaterThanOrEqual(0);
  expect(menu.x + menu.width).toBeLessThanOrEqual(320);
});
