# Plan: Un solo popover de información (`feat/popovers-info`)

Spec: `spec.md`, aprobada el 2026-11-27 con las decisiones de la §8. Progreso en `tasks.md`.

## Condiciones de entrada
1. ~~Spec y plan aprobados → `tasks.md`.~~ Hecho.
2. B1 en `develop` y confirmación de la PM → actualizar la rama desde `origin/develop` y repetir el inventario de §3 (B1 y B3 pueden haberlo movido).

## Fases

| # | Fase | Qué | Comprobación |
|---|---|---|---|
| 0 | Antes | Capturas de los popovers actuales (390 y 1440 px, claro y oscuro) y reproducir los fallos de §3.1 | Capturas guardadas fuera del repo |
| 1 | Posición | Test y después `popoverPosition.js` (RF3) | vitest |
| 2 | Componente | Tests y después `InfoPopover` + recetas: portal, apertura/cierre, foco, uno solo, eventos (RF1, RF2, RF5, RF6, RF8) | vitest |
| 3 | Capa y movimiento | `--z-popover`, keyframes, salida animada, movimiento reducido (RF4, RF7) | `shellTokens`, `lint:motion`, `lint:colors` |
| 4 | Migración | Rendimiento (`StatsCard`, `MmpAndEfCard`, `WeeklyVolumeAndFocusCard`) y detalle (`DetailHero`); borrar los viejos y `ui-retired.json` (RF9) | `lint:ui`, `lint:orphans`, integración |
| 5 | `title=` | Tabla 3.2 (RF10) | vitest |
| 6 | E2E y revisión | `e2e/popovers.spec.js`, `metrics.js`; revisión visual en el navegador integrado | `npm run verify`; E2E del spec nuevo en local |
| 7 | Registro | `docs/design/forma.md` (RF11); actualizar desde `develop`; `CHANGELOG.md`, `MEMORY.md`; PR a `develop` con capturas. **Sin mergear** | CI < 5 min |

Un commit por fase (`feat(ui): …`, `refactor(ui): …`, `test(e2e): …`, `docs: …`). Un solo PR.

## Riesgos
| Riesgo | Mitigación |
|---|---|
| Conflictos con B1 (tarjetas, `CalendarMonthView`) | No tocar código hasta que B1 esté en `develop` |
| Conflictos con B3 en `tokens.css` y `tailwind.config.js` | Cambios pequeños y localizados; revisar tras actualizar |
| El carrusel móvil monta cada pantalla dos veces | Identificadores con `useId`; cerrar si el ancla sale de la pantalla |
| Gestos del carrusel al tocar el popover | Detener los eventos en el panel; E2E en móvil |
| B4 rediseña el Calendario | El cambio allí se limita al disparador semanal y a los `title` |
