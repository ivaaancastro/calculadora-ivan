# Plan · Escala del esfuerzo del día

## Dependencia
Los PR 2 (#205, abierto) y 3 de B6 editan `useWellnessAnalytics.js` y `HealthPage.jsx`. El código empieza
cuando ambos estén en `develop`; entonces se actualiza la rama y se revisan las líneas citadas.

## Pasos (D1 = 0–100)
1. Actualizar `fix/esfuerzo-escala` sobre `origin/develop` y confirmar que el test de reproducción sigue
   fallando.
2. `HealthPage.jsx`: cortes de `strainInfo` a 90/70/50/30/10 y gasto del banco `score / 100 * 80`.
3. `ReadinessRings.jsx`: anillo sin `max={10}` ni `digits={1}`; subtítulo «De 0 a 100».
4. `glossary.js`: «Cuánto te ha exigido el día, de 0 a 100.»
5. Hook: retirar `effortLabel`, `effortColor` y sus cortes; `effort` queda como `{ score, tss }`. La fórmula
   no cambia.
6. Pruebas: extremos (carga 0 y muy alta) y `effort.score` de la prueba de humo en la escala nueva.
7. `npm run verify`.
8. Navegador integrado con `mockApp.js`: capturas antes y después a 390 y 1440 px, claro y oscuro.
9. CHANGELOG y MEMORY; commit `fix(salud): una sola escala para el esfuerzo del día`; PR a `develop` sin merge.

## Riesgos
- Conflictos con B6: se evitan esperando a sus PR 2 y 3.
- Si el PR 3 de B6 cambia `strainInfo` o el banco de energía, se ajusta el plan antes de implementar.
