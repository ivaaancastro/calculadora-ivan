# MEMORY — Estado persistente de "Forma" (calculadora-ivan)

> Versión corta, se lee al empezar cada sesión. El detalle histórico completo está en
> `docs/memory/memory-archivo-2026-11-12.md` (leer solo la sección que haga falta, con `offset`/`limit`).
> Cada agente actualiza este archivo al terminar su tarea, **sin añadir historia: la historia va a `tasks.md` de la rama**.

## 0. Reglas globales
- Flujo SDD: Especificar → Planificar → Presentar → Tareas → Implementar → Verificar → Registrar (ver `AGENTS.md`).
- Sin spec aprobada no hay código de producción. Ramas desde `develop`; nunca commit a `main`; merge solo vía PR y con autorización del usuario.
- Conventional Commits. Producción **no se toca** durante el rediseño: todo va a `develop`.

## 1. Estado actual
- **Capa 6 hecha** (#140–#163, `docs/branches/feat/capa6-v2-premium/`): v2 única (sin v1), CI de < 3 min sin capturas, secreto de Strava en la Edge Function `strava-token`, tema aplanado (`skin.css` mínimo, texto ≥ 11 px), paleta «Neón profundo» con una sola fuente de color, guía `docs/design/forma.md` y pantallas premium sin métricas repetidas. Pantallas aprobadas por el usuario (2026-11-26). **Pendiente:** decidir el merge a `main` (cambia producción). Siguiente capa: 7 (iOS).
- **Hecho antes (resumen en `CHANGELOG.md`, detalle en el historial de git):** Capas 0–5 del rediseño y Fase Premium A–D (PR #50–#139). Cada rama conserva su carpeta en `docs/branches/` (D12: se quedan en el repositorio, visibles en GitHub).
- **Tema (B3, `feat/tema-sistema`):** preferencia Sistema (sin clave `theme`) / `light` / `dark` en `useTheme.js`; `index.html` repite la lectura y los colores de `--canvas` (lo vigila `indexTheme.test.jsx`). Para la Capa 7: en la PWA de iOS en claro la barra de estado queda con texto blanco (`black-translucent`).
- **Cálculos (B1, `feat/calculos-centralizados`):** una sola implementación por cifra (`tssEngine`, `load.js`, `loadDistribution.js`, `zones.js`, `dates.js`); leer `docs/architecture/metricas.md` antes de tocar métricas. Fechas cortas: `formatDayShort` (no crear otra; Historial y detalle aún no la usan).
- **Datos (B8a, `docs/auditoria-datos`):** informe y recortes en `docs/branches/docs/auditoria-datos/informe.md`. Urgente: el auto-sync de Intervals rompe la app (S1, `fix` aparte; también en `main`). Recalibrado con datos reales (2026-11-28): 533 actividades, 8,5 MB por arranque, 90 % streams.
- **Bienestar (`fix/bienestar-una-consulta`, B8a P1):** una sola consulta `useWellnessQuery` (`['wellness',180]`, columnas explícitas); no volver a pedir `wellness_data` fuera de ella. Detalle en `tasks.md` de la rama.
- **Auto-sync de Intervals (`fix/intervals-auto-sync`):** corregido el bucle S1 (guarda en memoria: un intento por carga, día y credenciales). El E2E usa credenciales falsas vía `state.profile`. **Pendiente:** hotfix a `main` (`plan.md` de la rama).
- **Potencia (`fix/potencia-por-segundos`):** picos, medias y NP en segundos reales (`utils/streamTime.js`, `metricas.md` §7); no contar muestras como segundos. Pendiente: lo que sigue por muestras (§7). B2 PR 2 parte de este cambio.
- **Modo por deporte (B7, `feat/modo-por-deporte`):** la cifra se llama «Carga» (lo vigilan `cargaNaming.test.js` y `e2e/carga.spec.js`). Qué se practica y si hay potenciómetro (90 días) sale solo de `useSportPresence`; la serie de vatios se consulta en servidor. Resúmenes (PR 3): `summarizeBySport` + `common/SportSplit`, tiempo antes que carga y solo lo realizado.
- **Popovers (B5, `feat/popovers-info`):** toda explicación usa `ui/InfoPopover` (API y cuándo no usarlo en `docs/design/forma.md`); `--z-popover: 500`. Los tooltips de gráfica siguen con `ChartTooltip` (B2); segmentos del visor, sin tocar.
- **Calendario (B4, `feat/calendario-heatmap`):** mapa de carga y tinte del mes con la misma escala fija (`docs/design/forma.md`); sin botón «Forma»; `formatWeekdayShort` en `dates.js`. `ui/Modal` va en portal a `document.body` (`fix/modales-portal`): no volver a montar un `fixed` dentro del carril del pager. Sin uso: `chartTheme.pmc`, `--chart-pmc-*` y `--z-floating`.
- **Detalle (B2, `feat/detalle-actividad` y `feat/detalle-graficas`):** sin pestaña «Detalle»; Análisis se desplaza por dentro con el mapa fijo (la barra inferior no sale en `/activity/`). Cursor y zoom viven en almacenes (`detail/cursorStore.js`); series, resumen y picos en `detail/chartSeries.js` (no en `useActivityMetrics`); un solo marco de tooltip claro/oscuro. Falta probar pellizco y arrastre en el mapa en un móvil real.
- **Lenguaje y no repetir (B6, `docs/branches/feat/lenguaje-y-no-repetir/`):** aprobado D1–D8 = A; 4 PR en serie (1–3 mergeados; 4 gráfica de Forma, `feat/b6-grafica-forma`, en revisión: dos paneles, `tsbAxis`). Explicación junto a una cifra: `common/GlossaryInfo`. Nombres, explicaciones y unidades: solo desde `utils/glossary.js` (`titled()`; trinquete `glossary.test.js`). Planificadas: `planSport`/`planName` (`utils/sport.js`); cadencia: `cadenceFactor`.
- **Esfuerzo del día (`fix/esfuerzo-escala`):** escala 0–100 en cálculo, anillo, cortes (10/30/50/70/90), banco de energía y glosario; sustituye al 0–10 de la spec de B6. Sigue sumando la carga de ayer y hoy.
- **Zona segura (`fix/landing-safe-area`):** todo lo fijo arriba suma `env(safe-area-inset-top)` o usa `--nav-h-total`, no `--nav-h`.
- **Barra de estado iOS (`fix/barra-estado-ios`):** no volver a `black-translucent` (obsoleto; iOS difumina arriba). Las cabeceras fijas van a todo el ancho, opacas y sin `backdrop-blur`.
- **Disparador de explicación (`fix/cifras-detalle`):** `InfoPopover` con hijos añade un contenedor redondeado; separadores, márgenes y `first:`/`last:` van fuera de él.
- **Gráficas táctiles (`fix/graficas-tactiles`):** en gráficas con cursor táctil usar `touch-pan-y`, no `touch-manipulation`; dominios con holgura en `charts/headroom.js`. La barra superior solo falla la primera vez tras añadir el icono (iOS); no reproducible en el Simulador.
- **Árbol visible (`fix/arbol-visible`, P2 de B8a):** `MainTabsView` monta solo móvil o escritorio (`useMediaQuery`, corte 768 px) y, en móvil, cada pestaña en su primera visita (la vecina se precalienta). Una vista nueva no puede suponer que las demás pestañas estén montadas; cruzar los 768 px remonta la vista.
- **Streams aparte (`fix/streams-consulta`, P3 de B8a):** `streams_data` ya no vive en `['activities']`: `useActivityStreamsQuery` (`['activity-streams','recent'|'historical']`, incrementales por `id`) y `useActivitiesData` los une por id. Escribir streams con `setActivityStreams`, nunca con `setQueryData(['activities'])`; no colgar claves de streams de `['activities']`. P4 (`fix/streams-columnas`): los streams del arranque son parciales (solo time/heartrate/watts/velocity_smooth, marcados con `utils/partialStreams.ts`); una pantalla nueva de lista que lea otra clave (altitude, cadence, latlng, laps…) debe pedir el stream completo como el detalle (`useActivityStreams`) o ampliar `LIGHT_KEYS`.
- **Consulta ligera (`fix/actividades-ligeras`, P5 de B8a):** `LIGHT_COLS` no trae `map_polyline`, `description`, `notes`, `effort_perceived` ni `created_at`; el detalle pide la polilínea con `useActivityPolyline`. Una vista nueva que lea esas columnas debe pedirlas aparte (`lightColumns.test.js` lo vigila).
- **Strava (B8b, ruta A, `docs/branches/feat/b8b-strava/`):** decidido reducir (términos de Strava 2026-06-01: caché 7 días, «análisis», 1–10 atletas); sin webhooks. PR 1 `feat/b8b-tokens-servidor`: tokens en `strava_connections` (solo service role), el cliente usa `services/stravaProxy.js`; nunca leer ni escribir `profiles.strava_*` (la 012 las borra). PR 2-lite `feat/b8b-ui-sincronizacion`: estado en el store (`stravaStatus/LastSyncAt/WaitUntil/Unavailable`), `utils/stravaState.js`, `useStravaView`, pull-to-refresh móvil; `fetchStravaStatus` devuelve `unavailable` si falta la 011; bandera `VITE_STRAVA_ENABLED`. Siguiente: 012 (borrar `profiles.strava_*`) en PR aparte.
- **Beneficio y coach (`feat/beneficio-coach`, cerrado):** el beneficio de la sesión sale solo de `utils/trainingBenefit.ts` (nombres desde `glossary.js`; `calculateTrainingEffect` es un adaptador) y el resumen del coach de `utils/coachSummary.js` + `sessionContext.js` (frases en una sola tabla; nunca nombra el beneficio ni repite cifras; la suite recorre todas las combinaciones). `AnalysisSidebar` pinta escala 0–5, «Estimado», «Carga muy alta» y «Fuerza». Pendiente menor: caída de ritmo en la 2.ª mitad (spec §8.1.3). Detalle en `tasks.md` de la rama.
- **Origen de los datos (`fix/cierre-pendientes`):** cualquier vista de bienestar real usa `common/DataOrigin` (texto visible, nunca en popover, sin logotipos). Solo nombra Garmin con `icu_garmin_download_wellness === true` (campo sin verificar en una cuenta real). Las actividades de Strava no se atribuyen. Términos de intervals.icu vigentes el 2026-12-31.
- **Marca (B10, `feat/marca`):** «A · Cuesta» implementada; PR a `develop` pendiente de revisión. Marca solo con `common/BrandMark`; `public/` se regenera con `node scripts/brand-assets.mjs` (geometría en `brandGeometry.js`, colores `--brand*`). Falta probar el icono instalado en un móvil real y la vista previa en redes (tras el release).
- **Pendiente después:** Capa 7 (iOS). Roadmap: `docs/branches/feat/webapp-redesign/plan.md`.
- **Pendientes de producto:** funciones de pago a futuro (no prometer gratuidad); Strava se replantea por sus límites de API y se estudiará **Garmin**. Deuda de la Capa 4: `robots.txt`/`og:image` y CSS bloqueante.
- `feat/webapp-redesign` remoto = intento descartado: no hacer `git pull` ahí ni usar `archive/webapp-redesign-v1` ni `stash@{0}`.
- **Skill de la landing:** `.taste-skill/` (ignorado por git), solo para las páginas públicas.
- **Seguridad RLS (`fix/rls-publico`):** migración `009_drop_public_rls.sql` quita las políticas `USING (true)` de `activities`/`profiles`, los privilegios de `anon` y los avatares abiertos (ahora `<uid>/<fichero>`). Nunca crear políticas `true`: lo vigila `rlsPolicies.test.js`; tras tocar el esquema en producción, `node scripts/check-rls.mjs`. 009 y 010 ya aplicadas en producción (2026-12-04); rotación de tokens a cargo del usuario (`tasks.md`).

## 2. Reglas de trabajo del rediseño (resumen)
- **Colores:** una sola fuente, `src/styles/tokens.css` (`:root`/`.dark`) → `tailwindTokens.cjs` → Tailwind; `chartTheme.js` solo nombra tokens y lee sus valores de tokens.css. Nunca un hex suelto. `lint:colors` y `lint:motion` son trinquetes (solo bajan); `lint:palette` exige AA.
- **Diseño:** reglas y primitivas (`Hero`, `Stat`, `Delta`, `EmptyState`, `Segmented tabs`) en `docs/design/forma.md`. Un dato, un sitio (`e2e/metrics.spec.js`); cada control junto a lo que cambia.
- **Copias « 2»:** el repositorio vive en una carpeta sincronizada que crea copias `* 2.*` (también en `.git/refs`); están en `.gitignore`. Si `git fetch` falla con «bad object … 2», mover esa ref duplicada fuera de `.git`.
- **Primitivas:** `src/components/ui/` (`npm run lint:ui`, 14). «Centralizar sin unificar»; `className` solo para colocación y espaciado.
- **Cabecera:** mide exactamente `--nav-h` (60 px); nunca debe crecer.
- **Verificación (Capa 6, `AGENTS.md` §8 bis):** `npm run verify` en local; el CI rápido (< 4 min: `check` + `e2e` funcional y DOM contra la build en 2 shards, sin capturas ni `style-diff`; `E2E_PREVIEW=1` lo reproduce en local); revisión visual del agente en el navegador integrado (puerto 5180) con capturas antes/después en los PR de diseño.
- **E2E del CI sin contenedor** (2026-12-14): Chromium se instala en el runner; la descarga de la imagen de `mcr.microsoft.com` se colgaba. No volver a `container:`.
- Detalle de codemods, volcados, precedencia de `dark:` y trampas conocidas: archivo histórico, secciones «Cómo trabajar con…».

## 3. Contexto técnico
- Entrada `src/main.jsx` → `src/App.jsx`; store `src/store/useAppStore.js`; Supabase `src/supabase.js`; motores en `src/utils/`. `npm run lint:orphans` vigila que no queden ficheros sin importar.
- Tests: `src/__tests__/{unit,integration}`; E2E en `e2e/` (puerto 5273, datos simulados, fecha fija 2026-06-15); migraciones en `migrations/`.
- Auditoría vigente: `docs/branches/feat/capa6-v2-premium/auditoria.md`.

## 4. Specs
Todas en `docs/specs/` y `docs/branches/`. Tabla completa con estados: `docs/memory/` (archivo histórico, sección 3).

---
Última actualización: 2026-11-30
