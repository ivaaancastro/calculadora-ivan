# B6 · Plan

Spec: `spec.md`. Nada de código ni `tasks.md` hasta aprobar spec, plan y D1–D8.

## Orden
4 PR en serie hacia `develop` (comparten ficheros). El primero parte de `feat/lenguaje-y-no-repetir`;
cada siguiente sale de `develop` con el anterior mergeado (`feat/b6-glosario`, `feat/b6-no-repetir`,
`feat/b6-grafica-forma`). Rutas relativas a `src/` salvo `e2e/` y `docs/`.

## PR 1 · Fallos (no depende de decisiones) — RF-1
| Cambio | Ficheros |
|--------|----------|
| Visor con `sportOf`/`SPORT_LABELS` (título, etiqueta, icono, color) | `components/calendar/WorkoutViewerModal.jsx` |
| Mock `title` → `name`; ajustar esperas si cambian | `e2e/support/mockApp.js` |
| Cadencia de carrera igual en cifra, gráfica y vueltas | `hooks/useActivityMetrics.js`, `components/activity/detail/chartSeries.js` |
| Zonas de potencia en español desde `POWER_ZONES` | `utils/zones.js`, `hooks/useActivityMetrics.js` |
| Comprobar la diferencia de medias cabecera/gráfica (§4.5) y anotar el resultado | `tasks.md` |

Pruebas (vitest): visor por tipo con y sin nombre; cadencia; etiquetas de zona.

## PR 2 · Glosario y nombres — RF-2, RF-3, RF-8 (D1, D2, D8)
| Cambio | Ficheros |
|--------|----------|
| Glosario y trinquete de nombres | `utils/glossary.js` (nuevo), `utils/activityMetricDescriptions.js`, `__tests__/unit/{glossary,cargaNaming}.test.js` |
| Navegación | `components/layout/BottomNav.jsx`, `components/dashboard/Navbar.jsx` |
| CTL/ATL/TSB, rampa, ratio | `components/dashboard/{FormHero,EvolutionChart,AdvancedAnalytics}.jsx`, `components/calendar/{CalendarMonthView,PlannerModal}.jsx`, `utils/{load,statsNarrative,coachInsights}.js` |
| Salud | `hooks/useWellnessAnalytics.js`, `components/pages/HealthPage.jsx`, `components/health/{readiness.js,BiomarkersGrid,ReadinessRings}.jsx` |
| Detalle, Potencia y Perfil (zonas, unidades, textos) | `utils/{zones,activityMetricsBySport}.js`, `components/activity/detail/{AnalysisSidebar,LapsTab,ActivityCharts,ZonesCard,TelemetryPanel}.jsx`, `components/fitness/{EstimatedFtpCard,MmpAndEfCard}.jsx`, `components/pages/profile/{SportZonesSection,GeneralSection}.jsx`, `components/charts/ActivityHeatmap.jsx` |
| Textos esperados | `e2e/{dashboard,intervals-sync,metrics}.spec.js` y unitarias afectadas |
| Regla del glosario | `docs/design/forma.md` |

## PR 3 · No repetir y explicar — RF-4, RF-5, RF-6 (D4–D7)
| Cambio | Ficheros |
|--------|----------|
| R1–R3 | `utils/{formSummary,statsNarrative}.js`, `components/fitness/StatsHero.jsx`, `components/dashboard/FormHero.jsx` |
| VFC y Estrés (D5) | `utils/statsNarrative.js`, `hooks/useFitnessAnalytics.js`, `utils/fitnessStatsEngine.ts`, `components/pages/FitnessStatsPage.jsx` |
| R4, R5 | `utils/monthSummary.js`, `components/calendar/{MonthHero,CalendarMonthView}.jsx` |
| R6, R7 | `components/activity/detail/AnalysisSidebar.jsx`, `utils/activityMetricsBySport.js` |
| Popovers desde el glosario | héroes y tarjetas de Inicio, Rendimiento y Salud; tarjetas con texto propio (`PowerProfileCard`, `EstimatedFtpCard`, `ThresholdsCard`, `TrainingBalanceCard`, `RacePredictionsCard`, `WeeklyVolumeAndFocusCard`) pasan sus definiciones al glosario |

Pruebas (vitest): `formSummary`, `statsNarrative`, `monthSummary`, `hrvAnalysis`. E2E: solo ajustar.

## PR 4 · Gráfica de la Forma — RF-7 (D3)
`components/dashboard/EvolutionChart.jsx` (y su tarjeta si cambia la altura). Vitest: dominios y ejes
visibles. Revisión visual a 390 y 1440 px, claro y oscuro, con TSB negativo y positivo y proyección.

## Verificación y CI (todos)
- `npm run verify` antes de cada commit; capturas antes/después en PR 1–4.
- Sin casos E2E nuevos ni comparación visual: el CI (4 min 42 s) no crece.
- Al cerrar cada PR: `CHANGELOG.md`, `MEMORY.md`, `tasks.md`. No se mergea (lo revisa el PM).

## Riesgos
- «Rendimiento» en la barra inferior es más largo: lo cubren las pruebas `layout`/`mobile`; si no cabe, se consulta antes de abreviar.
- El mock con `name` puede cambiar textos que algún E2E espera.
- Quitar la VFC de Rendimiento (D5-A) toca `e2e` y unitarias de esa pantalla.
