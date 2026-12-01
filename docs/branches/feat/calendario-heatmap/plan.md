# Plan B4 — Calendario

Supone las opciones recomendadas (D1=A, D2=A, D3=B, D4=A, D5=A, D6=A). Un solo PR a `develop`.

## Pasos
1. **Botón Forma** — `pages/CalendarPage.jsx` (botón, estado y render); borrar
   `calendar/PmcFloatingChart.jsx`; quitar su entrada de `scripts/color-baseline.json`.
   `e2e/metrics.spec.js`: sustituir la lectura de la gráfica flotante por la del panel semanal
   (comprobar CTL, ATL y TSB de una semana frente al mismo PMC).
2. **Escala** — `utils/heatmapGrid.js` (cortes fijos, etiquetas de mes, 16 semanas) y
   `utils/calendarLoad.js` (misma escala para el tinte). Tests en `chartsForma.test.jsx` y
   `calendarLoad.test.js`. Son utilidades de pintado, no motores: no cambia ninguna cifra.
3. **Heatmap** — `charts/ActivityHeatmap.jsx`: título, `InfoPopover`, ejes, leyenda, selección de
   día (puntero y teclado) y tooltip propio con tokens (no se toca `ui/ChartTooltip.jsx`, de B2).
4. **Día abreviado** — `utils/dates.js`: añadir `formatWeekdayShort` (reutiliza `SHORT_WEEKDAYS`;
   `formatDayShort` no cambia). Usarlas en `CalendarMonthView`, `PlannerModal` y
   `WorkoutViewerModal` (los planes, con `planDayKey`); retirar `WEEKDAYS` de `calendarHelpers.js`.
5. **Pruebas** — unitarias de lo anterior; `e2e/calendar.spec.js` nuevo (tooltip, popover, sin botón
   Forma) y añadirlo a los proyectos `layout`/`mobile` si hace falta.
6. **Cierre** — `npm run verify`, capturas antes/después (390 y 1440, claro y oscuro), actualizar
   con `develop`, `docs/design/forma.md`, `CHANGELOG.md`, `MEMORY.md`, PR a `develop`.

## Ficheros compartidos o fuera de lo asignado (avisar)
| Fichero | Cambio |
|---------|--------|
| `src/utils/heatmapGrid.js`, `calendarLoad.js` | escala (zona de B1, ya cerrado) |
| `src/utils/dates.js` | solo añade una función |
| `e2e/metrics.spec.js` | paso 1 |
| `playwright.config.js` | solo si el spec nuevo corre en móvil |
| `scripts/color-baseline.json` | solo bajan entradas |
| `docs/design/forma.md` | nota del heatmap |
| `tokens.css`, `tailwind.config.js` | previsiblemente nada (niveles = `--chart-tss` con opacidad) |
| `e2e/support/mockApp.js`, `ui/index.js` | nada |

## Seguimiento (no entra)
- `chartTheme.pmc` y los tokens `--chart-pmc-*` quedan sin uso: retirarlos cuando B2 cierre
  `components/charts/**`.
- Texto recortado del KPI de carga en 390 px (`MonthHero`).

## Puertos
Dev 5187, E2E 5287.
