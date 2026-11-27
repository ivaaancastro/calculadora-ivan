# Tareas: `feat/popovers-info` (B5)

Spec aprobada el 2026-11-27 (D1=A, D2=A, D3=A, D4=B, D5=A; un popover por semana en el Calendario).

## Entrada (bloqueante)
- [ ] La sesión PM confirma que los tres PR de B1 están en `develop`
- [ ] Actualizar la rama desde `origin/develop`
- [ ] Repetir el inventario (spec §3) y anotar aquí lo que haya cambiado

## Fase 0 — Antes
- [ ] Capturas de los popovers actuales: 390 y 1440 px, claro y oscuro (fuera del repo)
- [ ] Reproducir en el navegador los fallos de la spec §3.1

## Fase 1 — Posición (RF3)
- [ ] Tests de `popoverPosition` (voltear, desplazar, bordes, áreas seguras, barra inferior)
- [ ] `ui/popoverPosition.js`

## Fase 2 — Componente (RF1, RF2, RF5, RF6, RF8)
- [ ] Tests `uiInfoPopover`: apertura y cierre, hover de 150 ms solo en «?» con ratón, foco, Escape dentro de `Modal`, uno solo abierto, eventos que no atraviesan
- [ ] `ui/InfoPopover.jsx` + `ui/infoPopoverClasses.js`: portal, recolocación y cierre si el ancla deja de verse o cambia la ruta

## Fase 3 — Capa y movimiento (RF4, RF7)
- [ ] `--z-popover` en `tokens.css` y `tailwind.config.js`; test `shellTokens`
- [ ] Keyframes de entrada y salida; movimiento reducido solo con opacidad

## Fase 4 — Migración (RF9)
- [ ] `StatsCard`, `MmpAndEfCard`, `WeeklyVolumeAndFocusCard`
- [ ] `DetailHero`; test de integración `activityDetailInfoPopover`
- [ ] Borrar `InfoTooltip`, `MetricTooltip`, recetas, tests, tokens `--tooltip-info*`; añadirlos a `scripts/ui-retired.json`

## Fase 5 — `title=` (RF10, spec §3.2)
- [ ] Calendario: un popover por semana (nombres completos y «Proy.»); ✓ con texto para lector de pantalla
- [ ] `DurationInput`: nombre accesible
- [ ] `MmpAndEfCard`: quitar el `title` dentro del tooltip de gráfica

## Fase 6 — E2E y revisión
- [ ] `e2e/popovers.spec.js` (escritorio y móvil); `e2e/support/metrics.js` ignora `[data-info-popover]`
- [ ] Revisión visual en el navegador integrado (puerto 5183): 390 y 1440 px, claro y oscuro
- [ ] `npm run verify`

## Fase 7 — Registro (RF11)
- [ ] `docs/design/forma.md`
- [ ] Actualizar desde `develop`; `CHANGELOG.md` y `MEMORY.md`; spec «implementada»
- [ ] PR a `develop` con capturas; CI < 5 min. No mergear
