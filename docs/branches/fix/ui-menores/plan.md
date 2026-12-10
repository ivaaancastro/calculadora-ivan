# Plan · Pendientes menores de interfaz (`fix/ui-menores`)

Parte de `spec.md` (misma carpeta), `MEMORY.md` y `AGENTS.md`. **Sin `tasks.md` ni código hasta que el usuario apruebe.**

## Propuesta de PR (todos a `develop`, en serie, sin tocar los 4 archivos de la otra sesión)
| PR | Rama | Contenido | Tamaño | Riesgo |
|----|------|-----------|--------|--------|
| 1 | `fix/modales-portal` | Punto 1: `Modal` con portal, alturas `dvh` y zona segura, teclado. | Medio (3 archivos + tests) | Medio: toca los 5 modales. |
| 2 | `fix/lenguaje-zonas-ritmo` | Punto 3: nombres en español de las zonas de ritmo (también de lo ya guardado) y test anti-inglés. | Pequeño | Bajo. |
| 3 | `fix/layout-320-y-hero` | Puntos 2 y 4: cortes a 320 px (2.1–2.6) y héroe de Rendimiento. Ambos son solo clases de Tailwind. | Pequeño–medio | Bajo; el 2.6 es una regla global (`skin.css`). |

Alternativa (D1): 4 PR, uno por punto (el héroe aparte). El orden 1 → 2 → 3 evita conflictos: los PR 1 y 2 no comparten archivos; el 3 toca `FitnessStatsPage.jsx` y `skin.css`, que no toca ningún otro.

## PR 1 · Modales (punto 1)
1. `Modal.jsx`: `createPortal(…, document.body)`; sin cambios de API (`open`, `onClose`, `variant`, `labelledBy`, `closeOnBackdrop`, `trapFocus`). Escape, pila y bloqueo de scroll no cambian.
2. `modalClasses.js`: `planner` y `viewer` con altura máxima `100dvh − 2rem − env(safe-area-inset-top) − env(safe-area-inset-bottom)` y cuerpo con `overflow-y-auto`; fondo con `pt/pb` de zona segura. Variante `sheet` ya usa `92dvh` y `pb-safe`.
3. Teclado: `useVisualViewport` solo con modal abierto (variable CSS con la altura visual) + `focusin` → `scrollIntoView({ block: 'center' })` en el planificador. No se toca la meta `viewport`.
4. Tests: migrar `uiModal.test.jsx` y `uiInfoPopover.test.jsx` (usan `renderToStaticMarkup`, que no admite portales) a Testing Library; E2E en `calendar.spec.js` (visor y planificador íntegros a 390 y 320 px, scroll interno, claro/oscuro) y `modal.spec.js` (los 4 modales dentro del viewport).
5. `npm run verify`; revisión visual en el navegador integrado a 390, 320 y 1440 px, claro y oscuro, con capturas antes/después (las «antes» ya están en la carpeta de notas).
6. Registro: CHANGELOG, MEMORY (quitar el «Bug previo» del Calendario y añadir «`Modal` va en portal»). Commit `fix(calendario): modales del visor y el planificador dentro de la pantalla en móvil`.

## PR 2 · Lenguaje (punto 3)
1. `zones.js`: `PACE_ZONES[i].label` y `calcPaceZones` con las 7 etiquetas en español (D3: usar `HR_ZONE_NAMES`).
2. `SportZonesSection.jsx`: el nombre sale del índice, no de `zone.label` guardado (perfiles antiguos con «Zone n»).
3. Test: `Zone \d` ausente con perfil nuevo y con `run_pace_zones` en inglés; lista de palabras prohibidas sobre los textos de `zones.js`. E2E: Ajustes → Zonas sin «Zone».
4. Registro y commit `fix(perfil): zonas de ritmo en español`.
5. Pendiente fuera de alcance: «Easy»/«Sprint» (`fitnessStatsEngine.ts`), cuando termine la otra sesión.

## PR 3 · 320 px y héroe (puntos 2 y 4)
1. 2.6 `skin.css`: excluir `.truncate` y `.whitespace-nowrap` de `text-wrap: pretty`; comprobar los 11 `<p>`.
2. 2.1 `WeekHeader`, 2.2 pestañas de Rendimiento, 2.3/2.4 maquetas de la landing, 2.5 chips de picos del detalle: clases responsivas bajo 360 px (`max-[359px]:` / `min-[360px]:`).
3. 4 `StatsHero`: KPI a la derecha desde `lg`, un solo KPI sin rejilla de 3 columnas, menos aire superior. Sin cambios por debajo de `lg`.
4. E2E de DOM: `layout.spec.js` a 320 px (sin recortes ni desbordamiento, con nombres largos en una actividad simulada) y medidas del héroe a 1440 px. Sin comparar capturas.
5. `npm run verify`; capturas antes/después a 320, 390, 1440 px, claro y oscuro. Commit `fix(layout): textos sin cortar a 320 px y encabezado de Rendimiento sin hueco`.

## Verificación común (AGENTS §8 bis)
`npm run verify` en local; un E2E concreto con `npm run verify -- --e2e <spec>`; el E2E completo, en el CI (< 5 min); `E2E_PORT` propio.

## Decisiones que necesito del usuario
- **D1. Reparto en PR:** (A, recomendada) 3 PR: modales / lenguaje / 320 px + héroe; (B) 4 PR, uno por punto.
- **D2. Préstamos en inglés** («Fitness», CTL/ATL/TSB, «Tempo», «Calibrar Fitness (CTL)»): (A, recomendada) se quedan como aprobó B6; (B) traducir también «Fitness» (p. ej. «Condición») en Ajustes y calendario, y revisar glosario y landing (PR aparte, más amplio).
- **D3. Nombres de las zonas de ritmo:** (A, recomendada) los mismos 7 nombres que las zonas de FC (Recuperación, Aeróbico, Tempo, Subumbral, Supraumbral, VO₂max, Anaeróbico), cuadran con los umbrales; (B) solo «Z1…Z7» sin nombre.
- **D4. Héroe de Rendimiento:** (A, recomendada) cifra de Forma a la izquierda y «Carga 7 d» a su derecha en la misma fila desde 1024 px; (B) mantener la columna y añadir contenido a la derecha (mini-gráfica de Forma de 30 días), lo que repite una cifra que ya vive en otra pestaña (contra la regla «un dato, un sitio»).
- **D5. «Easy» y «Sprint»** de `fitnessStatsEngine.ts`: (A, recomendada) PR posterior cuando la otra sesión termine; (B) pedirle que lo incluya.
- Aviso: la prueba de teclado en iPhone real no es automatizable; se pedirá comprobarla a mano tras el PR 1.
