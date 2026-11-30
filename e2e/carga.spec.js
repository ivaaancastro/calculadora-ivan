import { test, expect } from '@playwright/test';
import { setupApp, DETAIL_ACTIVITY_ID } from './support/mockApp.js';
import { SCREENS, openScreen, gotoReady } from './support/ui.js';

// Spec B7, RF-4: con los popovers cerrados ninguna pantalla muestra «TSS» (ni texto ni etiquetas).
for (const screen of SCREENS) {
  test(`Sin «TSS» a la vista · ${screen.name}`, async ({ page }) => {
    await setupApp(page, { authenticated: screen.auth });
    await openScreen(page, screen);
    const found = await page.evaluate(() => {
      const attrs = [...document.querySelectorAll('[aria-label], [title]')]
        .flatMap((el) => [el.getAttribute('aria-label'), el.getAttribute('title')]);
      return [document.body.textContent, ...attrs].filter((t) => /\bTSS\b/.test(t ?? '')).map((t) => t.match(/.{0,40}\bTSS\b.{0,20}/)[0]);
    });
    expect(found).toEqual([]);
  });
}

// RF-6: en bici con potenciómetro, lo experto queda plegado en «Más métricas».
test('Detalle en bici: potencia, NP y carga a la vista; el resto en «Más métricas»', async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, `/activity/${DETAIL_ACTIVITY_ID}`, '/history');
  const stats = page.locator('[data-detail="stats"]');
  for (const label of ['Potencia media', 'NP', 'Carga']) await expect(stats.getByText(label, { exact: true })).toBeVisible();
  const more = page.locator('[data-detail="more-stats"]');
  await expect(more).toBeHidden();
  await page.locator('[data-detail="more"] summary').press('Enter');
  for (const label of ['IF', 'VI', 'Trabajo']) await expect(more.getByText(label, { exact: true })).toBeVisible();
});
