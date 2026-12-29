# Backlog 2026-11 — Tablero de seguimiento

Lo mantiene la sesión PM. Última actualización: 2026-12-29.
**Producción:** las oleadas 1–3 (PR #166–#216) están en `main` desde el 2026-12-01 (release #213, `40a6171`). Los estados «En producción» tienen pendiente la prueba en iPhone real.

Base auditada: `develop` @ `cb595b8` (igual que `main` salvo el merge de la release #165). Auditoría por lectura de código, sin ejecutar la app.

**Estados:** Pendiente · Brainstorming · Spec (en redacción) · Por aprobar · Implementando · En revisión (PR) · En `develop` · En producción · Bloqueado.

## Tablero

| Bloque | Oleada | Depende de | Estado | Rama | PR | Sesión |
|--------|--------|-----------|--------|------|----|--------|
| **Fix auto-sync de Intervals (urgente, afecta a `main`)** | 1 | — | En producción y en `develop` | `fix/intervals-auto-sync` | #181, #184 | `fix-urgente-bucle-de-aut` |
| B1 Cálculos centralizados | 1 | — | En producción | `feat/calculos-distribucion` (última) | #168, #171, #175 | `b1-calculos` |
| B3 Tema | 1 | — | En producción | `feat/tema-sistema` | #169 | `b3-tema` (archivada) |
| B5 Popovers de información | 1 | código: tras B1 | En producción; falta probar en iPhone | `feat/popovers-info` | #178 | `b5-popovers` |
| B8a Auditoría de datos | 1 | — | En producción, calibrada con datos reales; recortes por decidir | `docs/auditoria-datos-calibrada` (última) | #172, #177 | `b8a-datos` |
| B2 Detalle de actividad | 2 | B1, B5 (y B3 por el mapa) | En producción; falta probar en iPhone | `feat/detalle-graficas` (última) | #182, #191 | `b2-detalle` |
| B4 Calendario | 2 | B1, B5 | En producción; falta probar en iPhone | `feat/calendario-heatmap` | #183 | `b4-calendario` |
| B7 Modo por deporte | 3 | B1 + brainstorming | En producción (3 de 3); falta probar en iPhone | `feat/modo-por-deporte-resumenes` (última) | #195, #197, #199 | `b7-deporte` |
| B6 Lenguaje y no repetir | 3 | B1, B2, B7 | En producción (4 de 4); falta probar en iPhone | `feat/b6-grafica-forma` (última) | #202, #205, #208, #211 | `b6-lenguaje` |
| Fix picos, NP y trabajo en segundos reales | 2 | B2 | En producción | `fix/picos-potencia` | #189 | — |
| Fix escala del esfuerzo (0–100) | 3 | B6 | En producción | — | #210 | `fix-escala-del-esfuerzo` |
| CI por debajo de 5 minutos | 3 | — | En producción | — | #204 | `ci` |
| Fix zona segura de la portada (iPhone) | — | — | En producción | — | #214 | — |
| Fix barra de estado (iPhone) | — | #214 | En producción; probado en Simulador | `fix/barra-estado-ios` | #215 | — |
| Fix cifras del detalle | — | B5 | En producción | `fix/cifras-detalle` | #216 | — |
| Fix gráficas táctiles | — | B2 | En producción; probado en iPhone | `fix/graficas-tactiles` | #218, #220 | — |
| B8a Recortes de arranque (P1–P5) | 4 | B8a | En producción (2026-12-09); falta medir bytes de red con sesión real | `fix/streams-columnas` (última) | #221, #222, #223, #224, #226, #227 | `b8a-p1-bienestar`, `b8a-p5-actividades`, `b8a-p2-arbol-visible`, `b8a-p3-streams`, `b8a-p4-columnas-streams` |
| Cierre: atribución de Garmin, categorías en español y sin Gemini | 5 | — | En producción (#247) | `fix/cierre-pendientes` | #245 | `cierre-pendientes-2` |
| Fix seguridad: políticas RLS públicas | — | — | En producción (migraciones 009 y 010 aplicadas el 2026-12-04; código en #227) | `fix/rls-publico` | #225, #227 | `urgente-cerrar-pol-ticas` |
| B8b Sincronización Strava (ruta A, reducida) | 4 | B8a | En producción (2026-12-10); migración 012 pendiente | `feat/b8b-ui-sincronizacion` (última) | #228, #229, #230, #231 | `b8b-strava` |
| Beneficio de sesión (escala 0–5) y resumen del coach | 5 | B6 | En producción (2026-12-10, release #240); probado por el usuario con cuenta real | `feat/beneficio-ui` (última) | #234, #236, #238, #239, #240 | `beneficio-coach` |
| Pendientes menores de interfaz | 5 | — | PR 1 y 2 en producción; PR 3 (textos a 320 px y hueco del hero) en producción (#247) | `fix/ui-menores` | #233, #235, #237, #242 | `ui-menores` |
| B9 Integraciones de salud (investigación) | 4 | — | Investigado; decisión: seguir como ahora (2026-12) | `docs/b9-salud-investigacion-2` (última) | #243, #244 | `b9-salud` |
| B10 Marca (iOS aparte) | 5 | — | Marca «A · Cuesta» en producción (#251) | `feat/marca` | #249 | `b10-marca` |
| B11 App de iOS (Capacitor) | 5 | B10 | Fases 1 y 2 en `develop` (#260, #261); release a `main` en #262 por aprobar; icono y guía en revisión; falta la prueba en iPhone y en Strava | `feat/ios-capacitor`, `feat/ios-strava`, `feat/ios-assets` | #260, #261, #262 | PM |

## Estado actual por bloque

### B1 Cálculos centralizados
Los 3 PR (fechas y zonas; PMC y carga; distribución de carga) están en `develop`; fórmulas en `docs/architecture/metricas.md`. Lo siguiente es la auditoría previa.

- **Existe:** `calculatePMC` y `calculateActivityTSS` (`src/utils/tssEngine.ts`), tabla de estados `formState.js`, tarjetas `TrainingBalanceCard` (3 categorías tipo Garmin) y `WeeklyVolumeAndFocusCard`.
- **Discrepancias:**
  - Segundo «TSB» en Rendimiento (`fitnessStatsEngine.ts` `getTrainingStatus`, medias de 28 y 7 días).
  - CTL, ATL y TSB se redondean por separado: pueden no cuadrar en pantalla.
  - Salud toma el último punto de la serie (hoy + 7), no hoy (`useWellnessInfo.js`).
  - El Calendario usa la serie filtrada por el rango del Dashboard y otra fórmula de proyección (`calendarEngine.js` `projectPmc`).
  - Fechas UTC en el PMC y locales en el Calendario.
  - El TSS cambia cuando llegan los streams o el histórico.
  - Tres rampas, cargas semanales con criterios distintos, zonas copiadas en varios sitios y con huecos.
  - El balance aeróbico asigna todo el TSS de una sesión a una sola categoría.
- **Falta:** módulo único de zonas y carga, convención hoy/ayer documentada, tests de ATL/TSB, redondeo, TSS por stream, hrTSS y tiempo en zonas.

### B3 Tema
Hecho (#169): opción «Sistema» en Ajustes, mapa según el tema y `theme-color` por tema.

### B5 Popovers de información
Hecho (#178): un solo `ui/InfoPopover` sustituye a `InfoTooltip`, `MetricTooltip` y los `title=` informativos del Calendario. Revisado a 1440 y 390 px, claro y oscuro, con datos simulados. **Falta probarlo en un iPhone real.** Fuera: tooltips de gráfica (B2) y heatmap (B4).

### B8a Auditoría de datos
Informe y recortes priorizados: `docs/branches/docs/auditoria-datos/informe.md`. Tamaños reales (SQL de solo lectura, 2026-11-28) y peticiones simuladas: un arranque descarga 8,5 MB (≈ 2,6 MB con gzip, estimado), 90 % streams; 533 actividades.

Sospechas iniciales, ya confirmadas (el corte a 1.000 filas, solo en el código y hoy sin efecto):
1. **Confirmado con datos simulados (2026-11-27):** el auto-sync de Intervals lanza ~53 sincronizaciones a la vez y la app cae en la pantalla de error (`useIntervalsAutoSync.js`). El código es igual en `main`.
2. Streams de 95 días descargados al arrancar; un refetch borra los históricos.
3. `wellness_data select('*')` de 180 días repetido y sin caché.
4. `activities` sin paginar (posible corte a 1.000 filas) y `profiles select('*')` con tokens.
5. Deep sync secuencial tras cada sync de Strava, sin parar con 429.

**Observación (revisión de #171, anterior a B1):** en la gráfica del Dashboard la Forma se dibujaba sobre un eje oculto. Resuelto en B6 (#211).

### B2 Detalle de actividad
Hecho en dos PR. #182: gráficas antes de Impacto y Coach, sin pestaña Detalle y día abreviado. #191: cursor único entre gráficas y mapa en los dos sentidos, zoom por arrastre, pellizco y teclado, «Restablecer», eje en distancia o tiempo y tooltip único (cambia también Rendimiento). Probado con datos simulados en Chromium, a 1440 y 390 px y en horizontal. **Falta probar en un móvil real** el pellizco y el arrastre sobre el mapa (sobre todo iOS Safari). El tooltip de Salud no se ha comprobado en navegador.
- **Pendiente (D4 del fix de potencia):** desacople, EF, efecto anaeróbico, pendiente de subidas, medias de vuelta y cadencia siguen contando muestras.

### B4 Calendario
- **Existe:** heatmap con título y leyenda Menos/Más.
- **Falta:** quitar el botón Forma (`CalendarPage.jsx`) y `PmcFloatingChart`; unidad, escala, meses y tooltip del heatmap; utilidad de fecha corta en `utils/dates.js`.

### B7 Modo por deporte
- **Existe:** piezas de detección de deporte (`utils/sport.js`, reparto por deporte).
- **Hecho:** «Carga» y «Más métricas», detección automática por datos, pestañas de Rendimiento y resúmenes por deporte.
- **CI (resuelto, #204):** el E2E corre contra el build de producción en 2 shards; ~2 min 20 s (antes hasta 5 min 40 s). `E2E_PREVIEW=1` lo reproduce en local.
- **CI (2026-12-17, en `develop`, #253):** los shards de E2E corren sin contenedor (la descarga de la imagen colgaba el job hasta el límite de 10 min), con Chromium instalado en el runner y la fuente sustituta fijada; CI en ~2 min 15 s.
- **Detalle (2026-12-17, en `develop`, #254):** la duración ya no se corta a 320 y 360 px. En producción (release #256, 2026-12-17). El E2E sigue midiendo sin Inter.

### B6 Lenguaje y no repetir
- **Hecho:** fallos de lenguaje (#202), glosario único (#205), sin repeticiones (#208) y la Forma en panel propio con eje, línea 0 y banda óptima (#211). Revisado en navegador con datos simulados.
- **Resuelto en #237 y #238 (release #240):** zonas de ritmo en español; `coachInsights` sustituido por `coachSummary`.
- **Resuelto en #242 (en producción, #247):** textos cortados a 320 px y hueco del encabezado de Rendimiento en escritorio.
- **Escala del esfuerzo (resuelto, #210):** anillo, estado, banco de energía y glosario leen 0–100, la escala en la que se calcula.

### B8b Sincronización Strava
- **Decisión D0 (2026-12-09): ruta A, reducir.** Los términos de Strava vigentes desde 2026-06-01 (caché de 7 días, restricción de «análisis», 1 a 10 atletas) chocan con el modelo de Forma. Strava queda como fuente opcional del propietario; sin webhooks ni worker. Respaldo: subida manual de FIT/GPX. Interruptor de emergencia: `VITE_STRAVA_ENABLED=false`.
- **Hecho y en producción:** tokens en `strava_connections` (RLS cerrada, migración 011 aplicada el 2026-12-10); `strava-token`, `strava-proxy` (lista blanca) y `strava-disconnect`; «Sincronizar», «Última sincronización hace X», tirar para actualizar y estados de espera y reconexión. Probado por el usuario con su cuenta real.
- **Pendiente:** migración 012 (borrar `profiles.strava_*`), en PR aparte tras verificar una semana que nada las lee.
- **Fuera de alcance (archivado en la spec):** webhooks, cola, backfill acotado, caché de 7 días, atribución.

### B9 Integraciones de salud
- **Existe:** sueño, VFC, FC en reposo, peso, VO2max, pasos y SpO2 vía intervals.icu a `wellness_data`. Sin integración directa. `intervals-proxy` desplegable pero sin llamadas desde `src`.
- **Aviso:** sin datos reales, Salud muestra datos simulados (`useWellnessData.js`).

- **Decisión (2026-12):** tras la investigación (#243, #244) se sigue como ahora (intervals.icu); se revisará si hace falta migrar.

### B10 Marca, iOS y marketing
- **Hecho (#249, en producción con #251):** símbolo «A · Cuesta» en favicon, iconos PWA (con maskable propio), portada, acceso y cabecera; `og:image` y `robots.txt`.
- **Sin comprobar:** icono instalado en un móvil real, favicon en Safari y vista previa al compartir en redes.
- **Falta:** Capacitor o iOS; marketing. Sin búsqueda en registros de marcas.

## Plan de la Oleada 1 (aprobado y lanzado el 2026-11-27)

Cada sesión usa su worktree desde `origin/develop` y redacta `spec.md` y `plan.md`. Sin aprobación no hay `tasks.md` ni código.

| Sesión | Escribe | No toca | Puerto dev / E2E |
|--------|---------|---------|------------------|
| B1 | `src/utils/{tssEngine,fitnessStatsEngine,calendarEngine,calendarLoad,pmcPoints,formState,formSummary,statsNarrative,kpiTrend,monthSummary,activityGroups,dates,calendarTemplates}`, nuevos `zones`/`load`; hooks de métricas y queries; `store`; `components/fitness/*`; consumidores en `dashboard/`, `calendar/`, `pages/`, `health/`; sus tests; `e2e/stats`, `e2e/metrics`, `mockApp` | tema, tooltips, `tokens.css` | 5181 / 5281 |
| B3 | `useTheme.js`, `index.html`, `vite.config.js`, `Navbar.jsx`, `activity/{ActivityMap.jsx,mapTiles.js}`, ajuste en Perfil si se aprueba; `e2e/layout`, `e2e/detail-map` | `src/utils` de métricas, tarjetas | 5182 / 5282 |
| B8a | `docs/branches/docs/auditoria-datos/` (solo documentos; scripts de medida en scratchpad) | `src/` | 5184 / — |
| B5 | `components/ui/*Tooltip*` y componente nuevo, llamadas en `fitness/*`, `detail/DetailHero`, `title=` informativos, `tokens.css`, sus tests, `e2e/mobile` | motores de cálculo | 5183 / 5283 |

**B1 propone 3 PR:** fechas y zonas; PMC, TSS y carga; distribución de carga. B5 implementa tras el tercero.

**Orden de código:** B1, B3 y B8a en paralelo. B5 redacta su spec a la vez e implementa cuando B1 esté en `develop` (comparten las tarjetas de Rendimiento y `CalendarMonthView`).
**Merges:** de uno en uno. Antes de cada PR, la sesión actualiza su rama con `develop` y solo entonces añade su entrada en `CHANGELOG.md` y `MEMORY.md`. La sesión PM revisa diff, CI y navegador antes de mergear. Nunca a `main`.

## Plan de la Oleada 2 y fix urgente (lanzado el 2026-11-28)

| Sesión | Escribe | Puerto dev / E2E |
|--------|---------|------------------|
| Fix auto-sync | `useIntervalsAutoSync.js`, `useIntervalsSync.js` y sus tests | 5185 / 5285 |
| B2 | `components/activity/**`, `ActivityDetailPage.jsx`, `components/charts/**` (salvo `ActivityHeatmap`), `ui/ChartTooltip`, `e2e/detail-*` | 5186 / 5286 |
| B4 | `components/calendar/**`, `CalendarPage.jsx`, `charts/ActivityHeatmap.jsx`, E2E del Calendario | 5187 / 5287 |

El 2026-11-28 se aprobaron las tres specs con las opciones recomendadas:
- **Fix auto-sync:** hotfix a `main` solo con este fix (el merge a `main` se autoriza aparte) y un reintento por apertura.
- **B2:** D1–D7 = A (mapa fijo, gráficas primero, sin «Perfil metabólico», eje en distancia, tooltip único).
- **B4:** TSS con cortes fijos, 16 semanas, tooltip, tinte con la misma escala y día abreviado en cada celda.

**Hallazgo de B4:** en móvil, el visor y el planificador del Calendario se abren fuera de pantalla (ya en `develop`).

**Hallazgo de B2 (resuelto):** picos de potencia, NP y VI contaban muestras como segundos. En `develop` desde el 2026-11-30 (#189); los picos de FC admiten paradas cortas (90 % de la ventana con pulso). Sin probar con datos reales. Pendiente (D4): el resto de heurísticas por muestras, en un fix aparte (el PR 2 de B2 ya está en `develop`; sin lanzar).

**Oleada 3 (2026-11-30):** B6 (D1–D8 = A), CI (D1–D3 = A) y B7 en `develop`. En el fix del esfuerzo se eligió la escala 0–100.

## Release a producción (2026-12-01)

- #213 mergeada en `main` con autorización explícita; Vercel desplegó y producción sirve el build nuevo (barra de estado `default`).
- Antes de publicar: app instalada probada en el Simulador de iOS (iOS 27, datos simulados): Inicio, Rendimiento, Calendario, Salud, actividades y detalle. #216 se verificó después en navegador de escritorio, no en el Simulador.
- **Pendiente:** prueba en iPhone real (borrar el icono y volver a añadirlo) y comprobación con la cuenta propia y datos reales.
- **Prueba en iPhone (2026-12-02):** gráficas poco amigables (Inicio no se recorre con el dedo; líneas pegadas arriba) → #218. La barra superior solo falla la primera vez tras añadir el icono; no reproducible en el Simulador.
- Sin probar en iOS: login, modales, pestañas Mapa e Intervalos y teclado.

## Release a producción (2026-12-09 y 2026-12-10)

- **#227 (2026-12-09):** B8a P1–P5 y el código de seguridad de avatares. Falta medir los bytes de red con sesión real.
- **#231 (2026-12-10):** B8b. Orden seguido: migración 011, `STRAVA_CLIENT_ID`, despliegue de las tres funciones y merge seguidos. El usuario confirmó que sincronizar funciona.
- **Incidente de seguridad (2026-12-04):** las políticas `"Public Access"` dejaban `activities` y `profiles` abiertas a la clave anónima. Cerrado y verificado en producción (009, 010). Los tokens de `profiles` pudieron estar expuestos; la rotación de las claves de Intervals.icu y Strava la aplazó el usuario.
- **Google Cloud:** proyecto suspendido por clave de Gemini filtrada (la app no usa Gemini); claves borradas y apelación enviada por el usuario. Pendiente limpiar la referencia `VITE_GEMINI_API_KEY` en `.env.example`, `src/main.jsx` y `playwright.config.js`.

- **#240 (2026-12-10):** beneficio de sesión y resumen del coach, modales del calendario y zonas de ritmo. Vercel no creó el despliegue de Producción tras el merge (sin fallo registrado); se lanzó a mano desde `c89fc7c` y se verificó en producción. Si se repite, revisar la integración Git del proyecto en Vercel.
- **Cierre (2026-12-14, #245, en producción con #247):** «Sprint» se queda, categorías de potencia en español, sin referencias a Gemini y atribución del origen. Garmin solo se nombra si la cuenta tiene `icu_garmin_download_wellness`; comprobado con la cuenta del usuario (sale `true`). Publicado antes de que entren en vigor los términos de intervals.icu (2026-12-31).
- **Visto y sin tocar:** la etiqueta «FTP estimado» se corta en el eje de la gráfica de potencia.

## Decisiones

| # | Decisión | Recomendación | Estado |
|---|----------|---------------|--------|
| D1 | TSB «hoy» o «ayer» | Hoy; redondear CTL y ATL y restar los enteros | Aprobada (2026-11-27) |
| D2 | ¿Los tooltips de gráfica entran en B5? | No: van en B2 | Aprobada (2026-11-27) |
| D3 | Posible bucle de auto-sync de Intervals | Que B8a lo mida primero y, si se confirma, `fix` propio | Aprobada (2026-11-27) |
| D0 (B8b) | ¿Seguir con Strava dados sus términos? | Ruta A: reducir | Aprobada (2026-12-09) |

**B7 (2026-11-30):** enfoque automático por datos, sin ajuste de deporte principal; la cifra se llama «Carga» sin unidad; en bici, IF, VI, EF y trabajo van en «Más métricas»; un deporte o potenciómetro cuenta si hay actividad en los últimos 90 días. Spec aprobada con la opción A en D1–D5. Paso 0 de D3 verificado con recuentos en Supabase (solo lectura, con permiso): las salidas anteriores al potenciómetro no traen serie `watts`.

El 2026-11-27 se aprobaron las cuatro specs de la Oleada 1 con las opciones recomendadas. El detalle está en el `spec.md` de cada rama:
- **B1:** TSB «hoy»; streams solo 95 días para el TSS; totales con todos los deportes; foco solo en horas; sin VFC inventada.
- **B3:** opción «Sistema» en Ajustes; el botón vuelve a ella; el mapa sigue el tema; se respetan preferencias; manifest oscuro.
- **B5:** sin dependencias; popover anclado también en móvil; apertura al pasar el ratón solo en «?»; un popover por semana en Calendario.
- **B8a:** datos simulados y consultas de solo lectura que ejecuta el usuario.
