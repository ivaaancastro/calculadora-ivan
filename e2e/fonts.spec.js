import { test, expect } from '@playwright/test';
import { setupApp } from './support/mockApp.js';
import { gotoReady } from './support/ui.js';

// Las medidas de texto de los demás E2E (cifras cortadas, cabeceras a 320 px) solo valen si el
// navegador usa Inter, como producción. `document.fonts.check` no sirve: da `true` aunque no haya
// ninguna fuente declarada. Se mira el estado de la fuente cargada.
test('Inter se carga desde el repositorio, sin red', async ({ page }) => {
  await setupApp(page, { authenticated: true });
  await gotoReady(page, '/stats');
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Inter' && f.status === 'loaded').length;
  });
  expect(loaded, 'Inter debe estar cargada').toBeGreaterThan(0);
});
