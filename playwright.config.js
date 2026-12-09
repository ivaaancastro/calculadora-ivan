/* global process */
import { defineConfig, devices } from '@playwright/test';

// Puerto propio para los E2E: no choca con un `npm run dev` del usuario en 5173
// ni reutiliza un servidor que sirva otro checkout.
const PORT = Number(process.env.E2E_PORT || 5273);
const BASE_URL = `http://localhost:${PORT}`;

// En CI (o con E2E_PREVIEW=1) las pruebas corren contra la build de producción: tarda menos de la
// mitad que el servidor de desarrollo y prueba lo que se despliega. En local, desarrollo.
const PREVIEW = !!(process.env.CI || process.env.E2E_PREVIEW);
const SERVE = `--port ${PORT} --strictPort`;

// Variables fijas para que la sesión simulada (e2e/support/mockApp.js) use
// siempre la misma clave de localStorage, tenga o no .env el desarrollador.
const E2E_ENV = {
  VITE_SUPABASE_URL: 'https://e2e-forma.supabase.co',
  VITE_SUPABASE_KEY: 'e2e-anon-key',
  VITE_GEMINI_API_KEY: '',
  // El id es público (URL de autorización); el canje del token lo simula mockApp.js
  // interceptando la Edge Function `strava-token`.
  VITE_STRAVA_CLIENT_ID: 'e2e-strava-client',
  VITE_STRAVA_REDIRECT_URI: 'http://localhost:5273/strava-callback',
};

// Specs que también corren en un teléfono (390 px con toque). El resto, solo en escritorio.
const MOBILE_SPECS = /(layout|mobile|popovers|calendar|detail-charts|strava)\.spec\.js/;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.E2E_WORKERS ? Number(process.env.E2E_WORKERS) : process.env.CI ? 4 : undefined,
  reporter: process.env.CI ? [['dot'], ['html', { open: 'never' }]] : [['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    timezoneId: 'Europe/Madrid',
    locale: 'es-ES',
    // La build registra el service worker de la PWA, que se saltaría los datos simulados.
    serviceWorkers: 'block',
  },

  projects: [
    {
      name: 'desktop',
      testIgnore: /mobile\.spec\.js/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testMatch: MOBILE_SPECS,
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 },
    },
  ],

  /* Servidor de Vite antes de las pruebas */
  webServer: {
    command: PREVIEW
      ? `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e ${SERVE}`
      : `npx vite ${SERVE}`,
    url: BASE_URL,
    reuseExistingServer: !PREVIEW,
    env: E2E_ENV,
    timeout: 180000,
  },
});
