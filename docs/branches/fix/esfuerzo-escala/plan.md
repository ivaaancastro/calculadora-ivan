# Plan · Escala del esfuerzo del día

## Dependencia
Los PR 2 (#205, abierto) y 3 de B6 editan `useWellnessAnalytics.js` y `HealthPage.jsx`. El código empieza
cuando ambos estén en `develop`; entonces se actualiza la rama y se revisan las líneas citadas.

## Pasos (opción A)
1. Actualizar `fix/esfuerzo-escala` sobre `origin/develop` y confirmar que el test de reproducción sigue
   fallando (el PR 2 cambia textos, no la escala).
2. En el hook, `effortScore = Math.round(100 · (1 − e^(−carga/110))) / 10` (0–10, un decimal).
3. Retirar `effortLabel`, `effortColor` y sus cortes de 0–100; `effort` queda como `{ score, tss }`.
4. Añadir al test los extremos: carga 0 → 0 y carga muy alta → máximo 10.
5. `npm run verify`.
6. Navegador integrado con `mockApp.js`: capturas antes y después a 390 y 1440 px, claro y oscuro.
7. CHANGELOG y MEMORY; commit `fix(salud): una sola escala para el esfuerzo del día`; PR a `develop` sin merge.

Con la opción B, los pasos 2–4 pasan a `HealthPage.jsx`, `ReadinessRings.jsx` y `utils/glossary.js`.

## Riesgos
- Conflictos con B6: se evitan esperando a sus PR 2 y 3.
- Si el PR 3 de B6 cambia `strainInfo` o el banco de energía, se ajusta el plan antes de implementar.
