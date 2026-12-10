# Spec · Pendientes menores de interfaz (`fix/ui-menores`)

## 1. Identificación
- **ID:** `spec-fix-ui-menores`
- **Título:** Cuatro pendientes menores de interfaz: modales del Calendario, textos cortados a 320 px, textos en inglés y hueco del encabezado de Rendimiento.
- **Autor:** agente (sesión `ui-menores`)
- **Fecha:** 2026-12-10
- **Estado:** aprobada por el usuario (2026-12-10), decisiones D1–D5 = A; en implementación

## 2. Objetivo
Corregir cuatro defectos visibles de la interfaz, cada uno en un PR pequeño a `develop`, sin cambiar cifras ni comportamiento de datos, y dejar pruebas de DOM (basadas en esperas, sin comparar capturas) que los vigilen.

## 3. Contexto y justificación
Los cuatro puntos salieron de la revisión de B4 y de la pasada de lenguaje de B6. Todos se reprodujeron en local con los datos simulados de `e2e/support/mockApp.js` (Playwright con sondas de DOM; sonda y capturas en la carpeta de notas de sesión `ui-menores-capturas/`, no en el repositorio). Medidas a 390, 320 y 1440 px, en claro y oscuro salvo donde se indica.

### Punto 1 · Modales del Calendario fuera de pantalla en móvil
**Evidencia (medida).** Con el calendario abierto a 390×844, al tocar un entreno planificado el visor se monta con el fondo en `x = -780…-390` y el cuadro en `x = -764…-406`: fuera de la pantalla (viewport 0…390). A 320×568, fondo `-640…-320`. El planificador («Planificar») igual: `-764…-406` a 390 px. Mismo resultado en claro y oscuro. Además, a 320×568 el fondo mide 68…576 px (el viewport acaba en 568), de modo que el cuadro del visor llega a 575 px y se corta por abajo.
**Causa.** `ui/Modal` no usa portal (decisión del PR 6 de capa 2) y es `position: fixed`. Se renderiza dentro de `MobileSwipePager`, cuyo carril lleva `transform: translateX(-N·100%)` y `will-change: transform`. Un ancestro con `transform` se convierte en el bloque contenedor de los descendientes `fixed`, así que `inset-0` ya no es el viewport sino el carril desplazado (la pestaña Calendario es la 3.ª: `-2 × 390 = -780`) y empieza bajo la cabecera (68 px). Las alturas `max-h-[90vh]` (planificador, visor) usan `vh`, no `dvh`, y no descuentan la zona segura.
**Alcance del bug.** Afecta a los dos modales del Calendario (`PlannerModal`, visor en `CalendarPage`). `AddActivityModal` (en `Dashboard.jsx`), `ConfirmDeleteActivityModal` (ruta de detalle) y `AuthModal` (landing) se montan fuera del carril; se verificará que siguen bien.

### Punto 2 · Textos cortados a 320 px
Inventario por sonda automática (elipsis, `line-clamp`, recortes por `overflow` de un ancestro) en las 8 pantallas, a 320, 390 y 1440 px, más revisión visual de capturas a 320 px. Sin desbordamiento horizontal de página en ninguna (`scrollWidth - clientWidth = 0`).

| # | Dónde | Medida | Estado | Corrección propuesta |
|---|-------|--------|--------|----------------------|
| 2.1 | Actividades, cabecera de semana (`dashboard/history/WeekHeader.jsx:20`) «Semana del 8 jun» | caja 93 px, texto 130 px (elipsis) a 320 px | Cortado «Semana del…» | Texto corto bajo 360 px: «8 jun» con `Sem.` solo si cabe; o permitir 2 líneas. Recomendado: `<span class="min-[360px]:hidden">Sem. 8 jun</span>` + versión larga desde 360 px. |
| 2.2 | Rendimiento, barra de pestañas Carga / Potencia / Carrera / Volumen (`role=tablist` «Secciones de Rendimiento») | caja 264 px, contenido 284 px (botones de 58/73/67/74 px): 20 px fuera, «Volumen» cortada por el borde derecho; la barra se desplaza sin indicio | Cortado | Bajo 360 px reducir el `px` de cada pestaña (≈ 5 px por lado ahorra los 20 px) o `text-[12px]`; la barra sigue siendo desplazable por si el texto del sistema es mayor. Se revisa que `Segmented` (primitiva) lo admita sin cambiar su API; si no, solo en esta pantalla. |
| 2.3 | Landing, maqueta del panel (`landing/DashboardPreview.jsx`): «Forma (TSB)», «Fitness (CTL)», «Fatiga (ATL)» | caja 44–45 px, texto 47–55 px | Elipsis | Pasar la sigla a una segunda línea o ocultarla bajo 360 px (`max-[359px]:hidden`). |
| 2.4 | Landing, `FeaturePreviews.jsx:107`: «FC reposo» | caja 57 px, texto 75 px | Elipsis | `FC` + `reposo` en dos líneas o `text-[11px]`; revisar la rejilla de 3 columnas bajo 360 px. |
| 2.5 | Detalle (390 px): chip de picos «Cima 690 m» (`activity/detail/TelemetryPanel.jsx:52`) | borde derecho a 410 px en un contenedor de 382 px: 28 px fuera | Recorte lateral de la unidad | Que la fila de picos haga `flex-wrap` o se desplace con `snap`; revisar también a 320 px. |
| 2.6 | Cabecera (`dashboard/Navbar.jsx:119`): línea del nombre «Atleta Prueba E2E», y cualquier `<p class="truncate">` de la app | a 320 px el `<p>` (86 px de ancho) mide 28 px de alto: 2 líneas, aunque lleva `truncate`. **Causa raíz:** `skin.css:44` (`:root p:not(pre *, code *) { text-wrap: pretty }`, especificidad mayor que `.truncate`) fija `text-wrap-mode: wrap` y anula el `white-space: nowrap` de `truncate`/`whitespace-nowrap`. Afecta a 11 `<p>` con `truncate`/`whitespace-nowrap` (Navbar ×4, `MmpAndEfCard` ×2, `GeneralSection`, `ProfilePage`, `DailyLog`, `TrainingBalanceCard`, `AnalysisSidebar`); la cabecera se mantiene en 60 px, pero el texto se parte. | Parte el texto en vez de recortarlo | Excluir de la regla `.truncate` y `.whitespace-nowrap` (`:root p:not(pre *, code *, .truncate, .whitespace-nowrap)`) en `skin.css`. Una línea, sin tocar los componentes; se comprueban los 11 sitios a 320, 390 y 1440 px. |

Sin hallazgos (a 320 y 390 px): Ajustes (todas sus pestañas), Calendario, Inicio, Salud y Detalle (salvo 2.5). «en 7 días»/«en 28 días» (1 px de ancho) son texto solo para lectores de pantalla, no un corte. **Límite de la medición:** los datos simulados son cortos; nombres de actividad, ciudades o planes largos pueden dar cortes nuevos. Por eso la prueba de DOM (RF-2) añade un caso con nombres largos.

### Punto 3 · Textos en inglés (zonas de ritmo y resto de la app)
**Evidencia.** Ajustes → Zonas → «Zonas de ritmo» a 320/390/1440 px muestra «Zone 1 … Zone 5c» (captura `perfil-zonas-320.png`). El rótulo viene de `PACE_ZONES[i].label` en `src/utils/zones.js:47-55` («Zone 1», «Zone 2», … «Zone 5a/5b/5c») y se **guarda** en la base: `calcPaceZones` copia `label` a `paceZones`, que `ProfilePage.jsx:135,279` y `useProfileQuery.ts:84,117` persisten en `profiles.run_pace_zones`. `SportZonesSection.jsx:93` pinta `zone.label`: por eso los perfiles ya guardados mostrarán inglés aunque se cambie la constante.
**Búsqueda sistemática.** (a) Barrido estático de todos los literales y textos JSX de `src/` (menos `__tests__`) con una lista de palabras inglesas y filtros de clases/identificadores; (b) texto renderizado de las 8 pantallas y sus `aria-label`/`title`/`placeholder` a 390 px. Resultado, ya sin falsos positivos:

| Texto | Dónde | Visible | Propuesta |
|-------|-------|---------|-----------|
| «Zone 1» … «Zone 5c» | `utils/zones.js:47-55`, mostrado en `SportZonesSection.jsx:93` | Sí (Ajustes → Zonas) | Nombre por posición con `HR_ZONE_NAMES` (Recuperación, Aeróbico, Tempo, Subumbral, Supraumbral, VO₂max, Anaeróbico): son exactamente las 7 zonas de ritmo (Z4 = 95–100 % del umbral, Z5a/b/c = 101–130 %). No leer `zone.label` guardado. |
| «Easy» (ritmos de Daniels) y el rótulo «Sprint» de fortalezas | `utils/fitnessStatsEngine.ts:858-860,873` | Sí (Rendimiento → Carrera / perfil de potencia) | **Fuera de alcance de esta sesión** (otra sesión edita ese archivo). Se anota para un PR posterior: «Fácil» y «Velocidad» (o «Esprint»). |
| «Swim» / «Workout» (claves) | `PlannerModal.jsx:62,64` | No: son claves, la etiqueta visible ya es «Natación»/«Otro» | Sin cambio. |
| «Error» | `common/StravaCallback.jsx:84` | Sí (pantalla de retorno de Strava, un instante) | «Error» es palabra española válida; sin cambio. |
| «Fitness», siglas CTL/ATL/TSB, «Tempo», «Strava», «FTP», «VO₂max» | `glossary.js`, calendario, landing, Ajustes («Calibrar Fitness (CTL)» en `GeneralSection.jsx:88`) | Sí | **Decisión del usuario (D2).** Son préstamos del medio y B6 los aprobó (D1–D8) como nombres con sigla. Por defecto no se tocan. |
| Sin otros textos en inglés en las 8 pantallas | — | — | — |

Los datos de entrada que vienen de fuera (nombres de actividades de Strava/Intervals, p. ej. «Morning Run») no son texto de la app y no se traducen.

### Punto 4 · Hueco en el encabezado de Rendimiento (escritorio)
**Evidencia (1440×900, claro y oscuro; mismo a 1024 y 768 px).** El contenedor de la página mide 1136 px (`x = 152…1288`). El título «Rendimiento» y su subtítulo acaban a ≈ y = 175 y el filete del héroe (`hero-rule`) empieza en y = 227: 52 px de aire. Dentro del héroe (`StatsHero` con `layout="stack"`), la cifra «+14» (Forma) mide ≈ 100 px y, debajo, la única cifra secundaria (`Carga 7 d`, 1 de 3 columnas de la rejilla `md:grid-cols-3`, ya que `buildStatsNarrative` devuelve un solo KPI) ocupa ≈ 150 px de 1136. El 85 % del ancho del héroe queda vacío y el héroe alcanza ≈ 250 px de alto para dos cifras. A 390 px no hay hueco.
**Causa.** `StatsHero` apila verticalmente y reserva una rejilla de 3 columnas (`md:grid-cols-3`) para un solo KPI; `pt-5` del héroe se suma a `gap-section-lg` entre cabecera y héroe.

## 4. Requisitos funcionales
- [ ] **RF-1 (modales).** Visor y planificador del Calendario se ven completos en móvil (390 y 320 px) y escritorio: el fondo cubre exactamente el viewport; el cuadro cabe con scroll interno; respeta zona segura (arriba y abajo) y no queda tapado por el teclado; Escape, clic fuera, bloqueo de scroll y `trapFocus` siguen igual.
- [ ] **RF-2 (320 px).** Ninguno de los textos 2.1–2.6 aparece cortado a 320 px; 390 y 1440 px no cambian de aspecto; `--nav-h` sigue en 60 px.
- [ ] **RF-3 (lenguaje).** Las 7 zonas de ritmo se nombran en español, también para los perfiles ya guardados con «Zone n». Ningún texto en inglés visible (menos los préstamos aprobados y los datos de entrada).
- [ ] **RF-4 (héroe).** A ≥ 1024 px el héroe de Rendimiento reparte figura y KPI en una fila y reduce el aire superior; ≤ 768 px queda como hoy.

## 5. Criterios de aceptación
- [ ] RF-1: con la pestaña Calendario activa a 390×844 y 320×568 (toque), tras abrir visor y planificador `[role=dialog]` está íntegro dentro del viewport (`left ≥ 0`, `right ≤ innerWidth`, `top ≥ 0`, `bottom ≤ innerHeight`, incluida la zona segura) y su contenido hace scroll interno cuando no cabe; en 1440 px se centra.
- [ ] RF-1: con la altura visual reducida a ~50 % (teclado simulado con `visualViewport`), el campo enfocado del planificador queda visible.
- [ ] RF-2: sin elementos con texto cortado en la lista 2.1–2.6 a 320 px (sonda de elipsis/recorte) y sin desbordamiento horizontal en las 8 pantallas.
- [ ] RF-3: `Zone \d` no aparece en el DOM de Ajustes → Zonas, con perfil nuevo y con `run_pace_zones` guardado con etiquetas inglesas; test de la lista de palabras prohibidas sobre `utils/zones.js` y los textos del DOM de las 8 pantallas.
- [ ] RF-4: a 1440 px el héroe mide ≤ 150 px de alto y figura y KPI comparten fila; la distancia título → filete ≤ 28 px; a 390 px las medidas no cambian.
- [ ] `npm run verify` y el CI en verde (< 5 min); capturas antes/después a 390 y 1440 px, claro y oscuro, en cada PR.

## 6. Diseño técnico
- **Punto 1.** `src/components/ui/Modal.jsx`: `createPortal(…, document.body)` (el tema usa `html.dark`, así que las variables siguen aplicando); `modalClasses.js`: `max-h-[90vh]` → `max-h-[calc(100dvh-2rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]` en `planner` y `viewer`, con `overflow-y-auto` en el cuerpo (el planificador ya tiene cuerpo con scroll; el visor, `flex-col` con cabecera fija). Teclado: hook `useVisualViewport` solo mientras hay modal abierto (fija `--modal-vh` desde `visualViewport.height`) y `focusin` → `scrollIntoView({ block: 'center' })`; sin tocar la meta `viewport` global (`interactive-widget` cambiaría los `100dvh` del carril). Pruebas unitarias de `uiModal.test.jsx` (`renderToStaticMarkup`) y `uiInfoPopover.test.jsx` pasan a `render` de Testing Library por el portal.
- **Punto 2.** Archivos: `styles/skin.css` (2.6, sin editar `AnalysisSidebar.jsx`: el cambio llega por la regla global), `WeekHeader.jsx`, la barra de pestañas de `FitnessStatsPage.jsx` (y `Segmented` si la regla es común; no se cambia su API), `DashboardPreview.jsx`, `FeaturePreviews.jsx`, `TelemetryPanel.jsx`. Solo clases de Tailwind; nada de tamaños fijos nuevos.
- **Punto 3.** `utils/zones.js` (etiquetas en español en `PACE_ZONES` y `calcPaceZones`), `SportZonesSection.jsx:93` (nombre por índice con `HR_ZONE_NAMES`; se ignora `zone.label` guardado). Sin migración: el valor guardado no se lee. Se mantiene la forma del objeto `paceZones` (lo vigila `profileSections.test.jsx`).
- **Punto 4.** `fitness/StatsHero.jsx` (KPI a la derecha desde `lg`: `lg:flex-row lg:items-end lg:justify-between`, `lg:border-t-0 lg:border-l`, `grid-cols-1` cuando hay un solo KPI), `pt-5` → `lg:pt-3`; sin tocar `ui/Hero` ni `buildStatsNarrative`.
- **Base de datos / servicios / store / rutas:** ninguno.
- **No se tocan:** `utils/coachInsights.js`, `utils/fitnessStatsEngine.ts`, `hooks/useActivityMetrics.js`, `components/activity/detail/AnalysisSidebar.jsx` (otra sesión).

## 7. Pruebas
- **Unitarias:** `uiModal.test.jsx` y `uiInfoPopover.test.jsx` (portal); `zones.test.js` (etiquetas sin inglés, mismos rangos); nuevo test del texto de `SportZonesSection` con etiquetas guardadas en inglés.
- **E2E (DOM, con esperas por estado, sin capturas ni `waitForTimeout`):** `calendar.spec.js` (visor y planificador íntegros en móvil y escritorio, scroll interno, teclado simulado) y `modal.spec.js` (los 4 modales dentro del viewport); `layout.spec.js` ampliado con 320 px (`horizontalOverflow` + sonda de recorte de 2.1–2.6, con un caso de nombres largos); `stats.spec.js` o `layout.spec.js` (medida del héroe a 1440 px); `profile`/`account.spec.js` («Zone» ausente).
- **Carril:** `fast` (no hay carril visual; revisión visual a ojo en el navegador integrado a 390, 320 y 1440 px, claro y oscuro, con capturas antes/después adjuntas al PR).

## 8. Notas adicionales
- **Decisiones del usuario:** D1 reparto en PR; D2 préstamos («Fitness», siglas); D3 nombres de las zonas de ritmo; D4 forma del héroe. Ver `plan.md`.
- **Riesgos.** Portal: cualquier CSS que dependiera de estar dentro de la página (p. ej. `.glass-nav` o escalas) debe revisarse; los tests con `renderToStaticMarkup` fallan hasta migrarlos. Teclado iOS: no reproducible en Playwright; se simula con `visualViewport` y se anota como pendiente de prueba en iPhone real.
- Fuera de alcance, para un PR posterior de otra sesión: «Easy» y «Sprint» de `fitnessStatsEngine.ts`.

## 9. Decisiones aprobadas (2026-12-10)
D1 = A: 3 PR (modales / lenguaje / 320 px + héroe). D2 = A: «Fitness» y CTL/ATL/TSB se quedan. D3 = A: zonas de ritmo con los 7 nombres de FC. D4 = A: héroe con Forma a la izquierda y «Carga 7 d» a la derecha. D5 = A: «Easy»/«Sprint» de `fitnessStatsEngine.ts` en un PR posterior.
