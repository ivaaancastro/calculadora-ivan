# Plan — Árbol visible (B8a · P2)

Decisión pendiente del PM: **precalentar la pestaña adyacente** (recomendado, 2 de 5 pestañas al inicio) o montar solo al llegar (mínimo coste, riesgo de tirón en el swipe).

## Tareas (un solo PR, tras aprobar)
1. `src/hooks/useMediaQuery.js` + test unitario.
2. `MainTabsView.jsx`: una variante según `useMediaQuery`, conjunto de pestañas visitadas, huecos vacíos para las no visitadas, precalentamiento de la adyacente (si se aprueba).
3. Reescribir `mainTabs.test.jsx` al nuevo comportamiento.
4. Prueba E2E en `mobile.spec.js` (solo la activa; tras swipe, la nueva y la anterior permanecen).
5. Correr E2E de: dashboard, layout, mobile, calendar, stats, summaries-layout, popovers, wellness-una-consulta; ajustar los que dependan de pestañas no visitadas.
6. `npm run verify` (filtrado con `| tail`).
7. Revisión visual: 390 y 1440 px, claro y oscuro, con `mockApp.js`; medir nº de gráficas montadas antes/después.
8. `CHANGELOG.md`, `MEMORY.md` (una línea), `tasks.md` de la rama.
9. Commits `perf(dashboard): …` / `test(…)`, PR a `develop`; confirmar CI < 5 min. Sin merge.

## Riesgos
Ver spec §8. Orden: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9.
