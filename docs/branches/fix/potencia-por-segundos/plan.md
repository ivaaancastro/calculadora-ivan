# Plan — Potencia y picos por tiempo real

Base: `spec.md`, asumiendo D1–D5 como se recomiendan. Un solo PR a `develop`, sin mergear.

## Pasos
1. **Tests en rojo** (`src/__tests__/unit/streamTime.test.js`): los casos de la spec §2, más `null`,
   tiempos repetidos y streams de distinta longitud. Caso de control a 1 Hz con los valores de hoy.
2. **`src/utils/streamTime.js`:** `toSeconds(values, time, { gap })`, `bestAverage` (sumas
   acumuladas), `timeWeighted` (media, segundos activos y total). La serie se cachea por array
   (`WeakMap`): los récords recorren cada actividad una vez por duración.
3. **`tssEngine.ts`:** `calculateNPAndDuration` usa el módulo y se exporta. Test: TSS igual que antes
   con mediana ≤ 5 s.
4. **`useActivityMetrics.js`:** solo el bloque de potencia de `proMetrics` (media, NP, VI, trabajo,
   picos). `chartData` no se toca.
5. **`fitnessStatsEngine.ts` y `useFitnessAnalytics.js`:** sustituir `getPeakPower`,
   `getPeakWindowWithSecondary` y `getPeakByTime`.
6. **Docs:** sección «Potencia y picos» en `metricas.md`, `CHANGELOG.md`, `MEMORY.md`.
7. **Verificar:** `npm run verify`; E2E `detail` y `metrics` con `E2E_PORT=5288` (los datos
   simulados, cada 30 s, cambian de cifras). Mirar el detalle en el navegador (puerto 5188).
8. **PR** a `develop`.

## Coordinación
- **B2 PR 2** (`feat/detalle-graficas`) saca `chartData` del mismo hook: este fix va antes.
  Los picos anotados en las gráficas que prevé B2 deben leer `proMetrics` o `streamTime.js`.

## Riesgos
- Cambian récords y eFTP en actividades con pausas o huecos (spec §6): irá en la descripción del PR.
- `ride` con huecos largos: la serie crece con la duración transcurrida (24 h = 86 400 puntos), asumible.
