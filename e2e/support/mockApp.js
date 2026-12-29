/**
 * Módulo único de datos simulados para los E2E (RF1).
 *
 * Contiene sesión, perfil, actividades, bienestar, entrenos planificados y la
 * fecha fija. Todo es determinista: no hay Math.random ni Date.now() sin fijar,
 * para que las capturas de referencia no cambien entre ejecuciones.
 *
 * Uso típico:
 *   test.beforeEach(async ({ page }) => { await setupApp(page, { authenticated: true }); });
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Instante fijo de la app en todas las pruebas (mediodía UTC). */
export const FIXED_NOW = new Date('2026-06-15T12:00:00Z');

/** Debe coincidir con `VITE_SUPABASE_URL` del webServer en playwright.config.js. */
export const SUPABASE_URL = 'https://e2e-forma.supabase.co';
export const SUPABASE_KEY = 'e2e-anon-key';
export const AUTH_STORAGE_KEY = 'sb-e2e-forma-auth-token';

export const MOCK_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'atleta@prueba.e2e',
  user_metadata: { full_name: 'Atleta Prueba E2E' },
  app_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
};

const expiresAt = Math.floor(FIXED_NOW.getTime() / 1000) + 60 * 60 * 24 * 365;

export const MOCK_SESSION = {
  access_token: 'mock-access-token-e2e',
  refresh_token: 'mock-refresh-token-e2e',
  expires_in: 3600,
  expires_at: expiresAt,
  token_type: 'bearer',
  user: MOCK_USER,
};

/** Fila de la tabla `profiles`. */
export const MOCK_PROFILE = {
  user_id: MOCK_USER.id,
  full_name: 'Atleta Prueba E2E',
  gender: 'male',
  weight: 70,
  fc_rest: 50,
  run_fc_max: 190,
  run_lthr: 170,
  run_zones_mode: 'lthr',
  run_threshold_pace: '4:30',
  bike_fc_max: 185,
  bike_lthr: 165,
  bike_zones_mode: 'lthr',
  bike_ftp: 250,
  intervals_athlete_id: null,
  intervals_api_key: null,
};

// PRNG determinista (mulberry32) para generar series reproducibles.
function prng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isoDay = (daysAgo) => {
  const d = new Date(FIXED_NOW.getTime() - daysAgo * 86400000);
  return d.toISOString().split('T')[0];
};

function buildStreams(seed, kind) {
  const rnd = prng(seed);
  const n = 120;
  const time = [];
  const heartrate = [];
  const watts = [];
  const altitude = [];
  const distance = [];
  const velocity = [];
  const cadence = [];
  const latlng = [];
  for (let i = 0; i < n; i++) {
    time.push(i * 30);
    heartrate.push(Math.round(120 + 40 * Math.sin(i / 14) + rnd() * 6));
    watts.push(kind === 'ride' ? Math.round(180 + 70 * Math.sin(i / 9) + rnd() * 10) : 0);
    altitude.push(Math.round(650 + 40 * Math.sin(i / 20)));
    distance.push(Math.round(i * (kind === 'ride' ? 230 : 95)));
    velocity.push(Number((kind === 'ride' ? 7.5 : 3.4) + Math.sin(i / 11) * 0.6).toFixed(2) * 1);
    cadence.push(Math.round((kind === 'ride' ? 85 : 84) + rnd() * 4));
    latlng.push([40.4168 + i * 0.0003, -3.7038 + Math.sin(i / 15) * 0.004]);
  }
  const wrap = (data) => ({ data });
  return {
    time: wrap(time),
    heartrate: wrap(heartrate),
    watts: wrap(watts),
    altitude: wrap(altitude),
    distance: wrap(distance),
    velocity_smooth: wrap(velocity),
    cadence: wrap(cadence),
    latlng: wrap(latlng),
  };
}

/** ~5 meses de entrenamientos, 4 por semana, hasta el día anterior a FIXED_NOW. */
export const MOCK_ACTIVITIES = (() => {
  const rnd = prng(2026);
  const list = [];
  const plan = [
    { dow: 1, type: 'Run', name: 'Rodaje suave', dur: 45, dist: 8000, el: 60, hr: 138, tss: 45, w: 0 },
    { dow: 2, type: 'Ride', name: 'Series de umbral', dur: 75, dist: 32000, el: 380, hr: 152, tss: 85, w: 215 },
    { dow: 4, type: 'Run', name: 'Tempo', dur: 55, dist: 11000, el: 90, hr: 158, tss: 65, w: 0 },
    { dow: 6, type: 'Ride', name: 'Salida larga', dur: 150, dist: 68000, el: 900, hr: 140, tss: 120, w: 195 },
  ];
  let id = 1;
  for (let daysAgo = 150; daysAgo >= 1; daysAgo--) {
    const day = new Date(FIXED_NOW.getTime() - daysAgo * 86400000);
    const dow = day.getUTCDay();
    const slot = plan.find((p) => p.dow === dow);
    if (!slot) continue;
    const k = 0.9 + rnd() * 0.2;
    list.push({
      id: `a-${id}`,
      user_id: MOCK_USER.id,
      strava_id: null,
      created_at: `${isoDay(daysAgo)}T08:00:00Z`,
      date: isoDay(daysAgo),
      type: slot.type,
      name: slot.name,
      description: null,
      notes: null,
      duration: Math.round(slot.dur * k),
      distance: Math.round(slot.dist * k),
      elevation_gain: Math.round(slot.el * k),
      hr_avg: Math.round(slot.hr * (0.97 + rnd() * 0.06)),
      watts_avg: slot.w ? Math.round(slot.w * k) : null,
      speed_avg: slot.type === 'Run' ? 3.4 : 7.5,
      calories: Math.round(slot.dur * 9 * k),
      effort_perceived: 5,
    });
    id += 1;
  }
  return list;
})();

/** Actividad usada por las pruebas de detalle (la más reciente, con telemetría). */
export const DETAIL_ACTIVITY_ID = MOCK_ACTIVITIES[MOCK_ACTIVITIES.length - 1].id;

/** Codifica [lat, lng] en el formato «encoded polyline» de Google/Strava (`map_polyline`). */
function encodePolyline(coords) {
  let out = '';
  let prev = [0, 0];
  const enc = (v) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let s = '';
    while (n >= 0x20) {
      s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return s + String.fromCharCode(n + 63);
  };
  for (const [lat, lng] of coords) {
    const cur = [Math.round(lat * 1e5), Math.round(lng * 1e5)];
    out += enc(cur[0] - prev[0]) + enc(cur[1] - prev[1]);
    prev = cur;
  }
  return out;
}

// BUG-13: actividades de hace más de 95 días (fuera de la carga en segundo plano).
// Una solo trae la ruta resumida (`map_polyline`); la otra tiene streams en Supabase,
// que el detalle pide por id.
const OLD = MOCK_ACTIVITIES.filter((a) => a.date < isoDay(100));
export const OLD_POLYLINE_ACTIVITY_ID = OLD[0].id;
export const OLD_STREAMS_ACTIVITY_ID = OLD[1].id;
OLD[0].map_polyline = encodePolyline(
  Array.from({ length: 40 }, (_, i) => [40.4168 + i * 0.0004, -3.7038 + Math.sin(i / 8) * 0.003]),
);

const STREAMS_BY_ID = Object.fromEntries(
  [...MOCK_ACTIVITIES.slice(-6), OLD[1]].map((a, i) => [
    a.id,
    buildStreams(100 + i, a.type === 'Ride' ? 'ride' : 'run'),
  ]),
);

/** Filas de `wellness_data` de los últimos 60 días. */
export const MOCK_WELLNESS = (() => {
  const rnd = prng(77);
  const rows = [];
  for (let daysAgo = 60; daysAgo >= 0; daysAgo--) {
    rows.push({
      user_id: MOCK_USER.id,
      date: isoDay(daysAgo),
      hrv: Math.round(62 + 8 * Math.sin(daysAgo / 6) + rnd() * 4),
      hrv_sdnn: null,
      sleep_secs: Math.round((7 + Math.sin(daysAgo / 4) * 0.8) * 3600),
      sleep_score: Math.round(78 + rnd() * 10),
      resting_hr: Math.round(50 + Math.sin(daysAgo / 8) * 2),
      weight: 70,
      body_fat: null,
      vo2max: 52,
      readiness: Math.round(70 + rnd() * 15),
      ctl: null,
      atl: null,
      steps: Math.round(8000 + rnd() * 3000),
      spo2: 97,
      respiration: 14,
      stress: null,
      soreness: null,
    });
  }
  return rows;
})();

export const MOCK_PLANNED = [
  {
    id: 'p-1',
    user_id: MOCK_USER.id,
    date: isoDay(-2),
    type: 'Run',
    name: 'Series 5x1000',
    description: '15m calentamiento\n5x 1km Z4 / 2m rec\n10m vuelta a la calma',
    duration: 60,
  },
  {
    id: 'p-2',
    user_id: MOCK_USER.id,
    date: isoDay(-4),
    type: 'Ride',
    name: 'Fondo con tempo',
    description: '2h Z2 con 3x15m Z3',
    duration: 120,
  },
];

// ── Interceptores ───────────────────────────────────────────────────────────

const json = (route, body, status = 200, headers = {}) =>
  route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) });

/** PostgREST devuelve un objeto (no un array) si la petición pide `.single()`. */
function respondRows(route, rows) {
  const accept = route.request().headers()['accept'] || '';
  if (accept.includes('vnd.pgrst.object')) {
    return rows.length
      ? json(route, rows[0])
      : json(route, { code: 'PGRST116', message: 'no rows', details: null, hint: null }, 406);
  }
  return json(route, rows);
}

/**
 * Intercepta Supabase (REST y auth) y bloquea el resto de la red externa
 * (fuentes de Google, teselas de mapas…) para que el render sea reproducible.
 *
 * `state.activities` permite a las pruebas de escritura añadir filas; los `DELETE` las quitan
 * y con `state.failDelete = true` responden 500. `state.profile` sobrescribe campos del perfil
 * (p. ej. un token de Strava para simular una cuenta conectada). Con `state.noPowerMeter` ninguna
 * telemetría trae la serie `watts` (salidas con vatios estimados). Las consultas de detección de
 * potenciómetro se anotan en `state.powerMeterRequests` si existe. Los streams (B8a · P3) se piden en dos
 * pasos: los `id` con streams (`state.streamsIdRequests`) y su contenido (`state.streamsDataRequests`).
 */
// Inter es la fuente de la app y las medidas de texto dependen de ella: se sirve desde el repo
// (latín, variable 300–900, OFL) en lugar de bloquear Google Fonts, que dejaba medir con la
// fuente del sistema, más estrecha. Sin red: el CSS y el archivo se responden desde aquí.
const INTER_WOFF2 = readFileSync(fileURLToPath(new URL('../fixtures/fonts/inter-latin.woff2', import.meta.url)));
const INTER_CSS = `@font-face{font-family:'Inter';font-style:normal;font-weight:300 900;font-display:swap;src:url(https://fonts.gstatic.com/e2e/inter-latin.woff2) format('woff2');}`;

export async function mockNetwork(page, state = {}) {
  const activities = state.activities || [...MOCK_ACTIVITIES];
  const profile = { ...MOCK_PROFILE, ...state.profile };
  const streamsOf = (id) => {
    const streams = STREAMS_BY_ID[id];
    if (!streams || !state.noPowerMeter) return streams;
    return Object.fromEntries(Object.entries(streams).filter(([key]) => key !== 'watts'));
  };

  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('http://localhost') || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.fallback();
    }
    if (url.startsWith(SUPABASE_URL)) return route.fallback();
    return route.abort();
  });

  // Después del bloqueo general: Playwright ejecuta primero el último handler registrado.
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: route.request().url().includes('family=Inter') ? INTER_CSS : '' }),
  );
  await page.route('https://fonts.gstatic.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: INTER_WOFF2 }),
  );

  // Playwright ejecuta primero el último handler registrado: lo genérico va antes,
  // lo específico después. Cualquier otra tabla o función → vacío.
  await page.route(`${SUPABASE_URL}/**`, (route) => json(route, []));

  await page.route(`${SUPABASE_URL}/auth/v1/**`, (route) => {
    const url = route.request().url();
    if (url.includes('/logout')) return route.fulfill({ status: 204, body: '' });
    if (url.includes('/token')) return json(route, { ...MOCK_SESSION });
    return json(route, MOCK_USER);
  });

  // RPC: `strava_status` (estado sin tokens) responde según `state.stravaConnected`; con
  // `state.stravaUnavailable` simula producción sin la migración 011 (la RPC no existe).
  // `strava_mark_synced` anota la hora en `state.stravaLastSync`.
  await page.route(`${SUPABASE_URL}/rest/v1/rpc/**`, (route) => {
    const url = route.request().url();
    if (url.includes('/rpc/strava_status')) {
      if (state.stravaUnavailable) return json(route, { code: 'PGRST202', message: 'function not found' }, 404);
      return json(route, state.stravaConnected
        ? { connected: true, status: state.stravaStatus || 'active', last_sync_at: state.stravaLastSync || null }
        : { connected: false, status: null, last_sync_at: null });
    }
    if (url.includes('/rpc/strava_mark_synced')) {
      state.stravaLastSync = FIXED_NOW.toISOString(); // el navegador usa FIXED_NOW como «ahora»
      state.stravaMarked = (state.stravaMarked || 0) + 1;
      return json(route, null);
    }
    return json(route, null);
  });

  // Edge Function `strava-token` (canje del código; guarda los tokens en servidor y solo responde
  // `{ connected: true }`). Guarda los cuerpos en `state.stravaTokenRequests` para comprobarlos.
  await page.route(`${SUPABASE_URL}/functions/v1/strava-token`, (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, body: '' });
    const body = req.postDataJSON() || {};
    if (state.stravaTokenRequests) state.stravaTokenRequests.push(body);
    if (body.grant_type !== 'authorization_code') {
      return json(route, { error: "'grant_type' no permitido" }, 400);
    }
    return json(route, { connected: true });
  });

  // Edge Function `strava-proxy`: el navegador nunca ve el token. Sin datos de Strava simulados.
  await page.route(`${SUPABASE_URL}/functions/v1/strava-proxy`, (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, body: '' });
    if (state.stravaProxyRequests) state.stravaProxyRequests.push(req.postDataJSON() || {});
    if (state.stravaProxyStatus) return json(route, { error: 'Strava' }, state.stravaProxyStatus);
    return json(route, []);
  });
  await page.route(`${SUPABASE_URL}/functions/v1/strava-disconnect`, (route) =>
    route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, body: '' }) : json(route, { disconnected: true }),
  );

  await page.route(`${SUPABASE_URL}/rest/v1/profiles*`, (route) => {
    const method = route.request().method();
    if (method !== 'GET') return json(route, [profile], 200);
    return respondRows(route, [profile]);
  });

  await page.route(`${SUPABASE_URL}/rest/v1/wellness_data*`, (route) =>
    route.request().method() === 'GET' ? respondRows(route, MOCK_WELLNESS) : json(route, []),
  );

  // Atleta de Intervals.icu (atribución del origen): solo si la prueba pasa `state.athlete`.
  if (state.athlete) {
    await page.route('https://intervals.icu/api/v1/athlete/**', (route) =>
      route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(state.athlete) }),
    );
  }

  await page.route(`${SUPABASE_URL}/rest/v1/planned_workouts*`, (route) =>
    route.request().method() === 'GET' ? respondRows(route, MOCK_PLANNED) : json(route, []),
  );

  await page.route(`${SUPABASE_URL}/rest/v1/activities*`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'POST') {
      const body = req.postDataJSON();
      const rows = (Array.isArray(body) ? body : [body]).map((r, i) => ({
        ...r,
        id: `new-${activities.length + i}`,
        created_at: FIXED_NOW.toISOString(),
      }));
      activities.push(...rows);
      return json(route, rows, 201);
    }
    if (req.method() === 'DELETE') {
      if (state.failDelete) return json(route, { message: 'fallo simulado' }, 500);
      const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
      const i = activities.findIndex((r) => String(r.id) === id);
      if (i >= 0) activities.splice(i, 1);
      return route.fulfill({ status: 204, body: '' });
    }
    if (req.method() !== 'GET') return json(route, []);

    const select = url.searchParams.get('select') || '';
    if (select === 'id' && url.searchParams.get('streams_data') === 'not.is.null') {
      // Streams (B8a · P3), paso 1: qué actividades de la ventana (`gte`) o anteriores (`lt`) tienen streams.
      state.streamsIdRequests?.push(req.url());
      const dateFilter = url.searchParams.get('date') || '';
      const [op, cutoff] = [dateFilter.slice(0, dateFilter.indexOf('.')), dateFilter.slice(dateFilter.indexOf('.') + 1)];
      const rows = Object.keys(STREAMS_BY_ID)
        .filter((id) => {
          const date = activities.find((a) => a.id === id)?.date;
          return date && (op === 'gte' ? date >= cutoff : date < cutoff);
        })
        .map((id) => ({ id }));
      return json(route, rows);
    }
    if (select.startsWith('id,time:streams_data->time')) {
      // Paso 2 (B8a · P4): solo time/heartrate/watts/velocity_smooth, por ruta JSON, de los `id` que faltan (`id=in.(…)`).
      state.streamsDataRequests?.push(req.url());
      const ids = (url.searchParams.get('id') || '').replace(/^in\.\(|\)$/g, '').replace(/"/g, '').split(',');
      return json(route, ids.filter((id) => STREAMS_BY_ID[id]).map((id) => {
        const s = streamsOf(id);
        return { id, time: s.time ?? null, heartrate: s.heartrate ?? null, watts: s.watts ?? null, velocity_smooth: s.velocity_smooth ?? null };
      }));
    }
    if (select === 'map_polyline') {
      // Polilínea de una sola actividad (el detalle la pide; la consulta ligera ya no la trae).
      const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
      state.polylineRequests?.push(req.url());
      return respondRows(route, [{ map_polyline: activities.find((r) => String(r.id) === id)?.map_polyline ?? '' }]);
    }
    if (select === 'streams_data') {
      // Streams de una sola actividad (`fetchActivityStreams`, detalle por URL directa).
      const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
      return respondRows(route, [{ streams_data: streamsOf(id) ?? null }]);
    }
    if (select === 'id' && url.searchParams.has('or')) {
      // Detección de potenciómetro (spec-b7, RF-2): candidata con `watts` o aún sin streams.
      state.powerMeterRequests?.push(req.url());
      const ids = (url.searchParams.get('id') || '').replace(/^in\.\(|\)$/g, '').replace(/"/g, '').split(',');
      const found = state.noPowerMeter
        ? undefined
        : ids.find((id) => !streamsOf(id) || streamsOf(id).watts);
      return json(route, found ? [{ id: found }] : []);
    }
    // Consulta ligera de la app (P5 de B8a): sin la polilínea ni las columnas sin uso.
    const LIGHT_OUT = ['map_polyline', 'description', 'notes', 'effort_perceived', 'created_at'];
    const light = activities.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !LIGHT_OUT.includes(k))));
    return respondRows(route, light);
  });
}

/**
 * Prepara la página: fecha fija, sin aleatoriedad, sin animaciones y, si se
 * pide, con la sesión ya guardada en localStorage (como tras iniciar sesión).
 */
export async function setupApp(page, { authenticated = false, theme = 'light', state } = {}) {
  // Fecha base fija pero el reloj sigue avanzando: con `clock.setFixedTime` las
  // animaciones de Recharts (basadas en Date.now) se quedan congeladas al inicio.
  await page.addInitScript((fixedMs) => {
    const RealDate = Date;
    const offset = fixedMs - RealDate.now();
    class FixedDate extends RealDate {
      constructor(...args) {
        if (args.length === 0) super(RealDate.now() + offset);
        else super(...args);
      }
      static now() {
        return RealDate.now() + offset;
      }
    }
    // eslint-disable-next-line no-global-assign
    Date = FixedDate;
  }, FIXED_NOW.getTime());
  await mockNetwork(page, state);

  await page.addInitScript(
    ({ authenticated: auth, theme: th, key, session }) => {
      // Aleatoriedad reproducible (el simulador de bienestar usa Math.random).
      let seed = 42;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      try {
        // Solo la primera carga de la pestaña: tras un cierre de sesión o un
        // borrado de cuenta, una recarga no debe volver a iniciar sesión.
        if (!sessionStorage.getItem('e2e-seeded')) {
          sessionStorage.setItem('e2e-seeded', '1');
          if (th) localStorage.setItem('theme', th); // null: sin preferencia (Sistema)
          if (auth) localStorage.setItem(key, JSON.stringify(session));
        }
      } catch {
        /* storage no disponible */
      }
    },
    { authenticated, theme, key: AUTH_STORAGE_KEY, session: MOCK_SESSION },
  );

  // Animaciones y transiciones desactivadas, y cursor oculto.
  await page.addInitScript(() => {
    const style = document.createElement('style');
    style.setAttribute('data-e2e', 'no-motion');
    // También oculta el botón flotante de React Query Devtools (solo existe en dev).
    style.textContent = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}.tsqd-parent-container,.tsqd-open-btn-container,[class*="tsqd-"]{display:none!important}`;
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style));
  });
}
