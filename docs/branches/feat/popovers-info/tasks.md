# Tareas: `feat/popovers-info` (B5)

Spec aprobada el 2026-11-27 (D1=A, D2=A, D3=A, D4=B, D5=A; un popover por semana en el Calendario).

## Entrada (bloqueante)
- [x] La sesión PM confirma que los tres PR de B1 están en `develop`
- [x] Actualizar la rama desde `origin/develop`
- [x] Repetir el inventario (spec §3) y anotar aquí lo que haya cambiado

## Fase 0 — Antes
- [x] Reproducidos los popovers actuales en el navegador (1440 px, claro); **sin** juego completo de capturas «antes»
- [x] Reproducir en el navegador los fallos de la spec §3.1

## Fase 1 — Posición (RF3)
- [x] Tests de `popoverPosition` (voltear, desplazar, bordes, áreas seguras, barra inferior)
- [x] `ui/popoverPosition.js`

## Fase 2 — Componente (RF1, RF2, RF5, RF6, RF8)
- [x] Tests `uiInfoPopover`: apertura y cierre, hover de 150 ms solo en «?» con ratón, foco, Escape dentro de `Modal`, uno solo abierto, eventos que no atraviesan
- [x] `ui/InfoPopover.jsx` + `ui/infoPopoverClasses.js`: portal, recolocación y cierre si el ancla deja de verse o cambia la ruta

## Fase 3 — Capa y movimiento (RF4, RF7)
- [x] `--z-popover` en `tokens.css` y `tailwind.config.js`; test `shellTokens`
- [x] Keyframes de entrada y salida; movimiento reducido solo con opacidad

## Fase 4 — Migración (RF9)
- [x] `StatsCard`, `MmpAndEfCard`, `WeeklyVolumeAndFocusCard`
- [x] `DetailHero`; test de integración `activityDetailInfoPopover`
- [x] Borrar `InfoTooltip`, `MetricTooltip`, recetas, tests, tokens `--tooltip-info*`; añadirlos a `scripts/ui-retired.json`

## Fase 5 — `title=` (RF10, spec §3.2)
- [x] Calendario: un popover por semana (nombres completos y «Proy.»); ✓ con texto para lector de pantalla
- [x] `DurationInput`: nombre accesible
- [x] `MmpAndEfCard`: quitar el `title` dentro del tooltip de gráfica

## Fase 6 — E2E y revisión
- [x] `e2e/popovers.spec.js` (escritorio y móvil); `e2e/support/metrics.js` ignora `[data-info-popover]`
- [x] Revisión visual en el navegador integrado (puerto 5183): 390 y 1440 px, claro y oscuro
- [x] `npm run verify`

## Fase 7 — Registro (RF11)
- [x] `docs/design/forma.md`
- [x] Actualizar desde `develop`; `CHANGELOG.md` y `MEMORY.md`; spec «implementada»
- [ ] PR a `develop`; CI < 5 min. No mergear (revisa y mergea la PM)

## Notas de ejecución (2026-11-28)
- Inventario tras B1: «Horas por zona» ya no tiene ayudas por categoría; `TrainingBalanceCard` pasa a «Distribución de carga» (usa `StatsCard info`); el `title` de `PlannerModal` ya no existe. Resto igual que la spec §3.
- Fallo reproducido en el detalle a 1440 px: el popover salía en x = 1647 (fuera) y con `z-index: auto`.
- Cambio respecto a la spec: la barra inferior se mide (`[data-shell="dock"]`) en vez de reservarse siempre; en el detalle no la hay y la última fila no abría (E2E `borde inferior`).
- Revisión visual «después»: 1440 claro (Rendimiento), 1440 oscuro (detalle, Calendario), móvil 375 oscuro (Rendimiento) y claro (detalle); E2E a 390 y 1440. Capturas no adjuntas al PR.
- `.claude/launch.json` volvió a su estado; el servidor de datos simulados para la revisión vivía en el directorio temporal.
