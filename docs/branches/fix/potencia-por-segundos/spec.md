# Spec — Potencia y picos por tiempo real

- **ID:** `fix-potencia-por-segundos` · **Fecha:** 2026-11-28 · **Estado:** implementada (aprobada el 2026-11-28)

## 1. Objetivo
Que NP, VI, potencia media, trabajo y todos los picos (detalle y récords) midan segundos reales,
no número de muestras.

## 2. Reproducción
Test temporal contra el código actual (`develop`, 69a148f). Será la base de los tests definitivos.

| Caso (vatios constantes salvo indicación) | Detalle | Perfil de potencia / eFTP (`fitnessStatsEngine`) | Récords (`useFitnessAnalytics`) |
|------|---------|------|------|
| 1 Hz, 200 W, 30 min | correcto | correcto | correcto |
| cada 5 s, 200 W, 30 min | 10m y 20m = **0** | correcto | falta 1s |
| cada 30 s, 200 W, 60 min (datos simulados) | 5m, 10m, 20m = **0**; «1m» son 30 min | **todo 0** | falta de 1s a 15s |
| 20 min a 300 W (1 s) + 20 min a 100 W (8 s) | NP **292** (`tssEngine`: 253), media **278** (real ≈ 200) | — | 40m = **280** (real ≈ 200) |
| 10 min a 250 W + pausa de 10 min + 10 min | trabajo **450 kJ** (real 300) | 20m = 125 | 20m = **250** (salta la pausa) |

## 3. Dónde se repite el supuesto
| Sitio | Fallo | ¿Entra? |
|-------|-------|---------|
| `useActivityMetrics`: media, NP, VI, trabajo, `getBestPower` | muestras = segundos; el trabajo usa el tiempo transcurrido | Sí |
| `fitnessStatsEngine.getPeakPower` (eFTP y su historial, perfil, VO2máx por MAP) | por tiempo, pero **todo hueco > 5 s vale 0 W** | Sí |
| `fitnessStatsEngine.getPeakWindowWithSecondary` (VO2máx bici y carrera) | exige `muestras > 0,8 × segundos`; media por muestra | Sí |
| `useFitnessAnalytics.getPeakByTime` (récords de potencia, FC y velocidad) | media por muestra; atraviesa pausas | Sí |
| Perfil, escáner de LTHR (`zonesCalc.getPeakByTime`; detectado al implementar) | media por muestra; atraviesa pausas | Sí |
| `tssEngine.calculateNPAndDuration` (TSS) | correcto hasta 10 s; con muestreo más grueso encoge la duración | Sí (D2) |
| VO2máx «estado estable»: ventanas de 180 muestras | muestras = segundos | No (D4) |
| Desacople y EF: umbrales de 1200, 600, 300 y 150 muestras | muestras = segundos | No (D4) |
| Efecto anaeróbico (10 muestras), pendiente de subidas (10), medias de vuelta y cadencia | por muestra | No (D4) |
| `zones.secondsInZones`, `loadDistribution`, hrTSS | por tiempo | Sin fallo |

## 4. Requisitos
- **RF1.** Un módulo nuevo, `src/utils/streamTime.js`, reconstruye la serie a 1 Hz. Cada muestra
  cubre el intervalo que termina en ella (como `secondsInZones`).
- **RF2.** Umbral de pausa `H = max(10 s, 2 × mediana de los intervalos)`. Un hueco ≤ H se rellena
  con la muestra; uno mayor es una pausa.
- **RF3.** Picos: mejor media de N segundos reales. La pausa vale 0 en potencia y velocidad. En FC se
  promedian solo los segundos con pulso, que deben ser al menos el 90 % de la ventana: caben paradas
  cortas, no una pausa larga. Misma regla para el pulso que acompaña a un pico (VO2máx). Si la sesión
  dura menos de N, no hay pico.
- **RF4.** NP: la de `tssEngine` (la pausa se acorta a H); detalle y TSS usan la misma función.
- **RF5.** Media y trabajo: ponderados por tiempo, sin pausas. `VI = NP / media`.
- **RF6.** Detalle, récords, eFTP, perfil y VO2máx por picos usan la misma función de picos.
- **RF7.** Muestras sin dato (`null`) cuentan 0 en potencia y velocidad, y no cuentan en FC.
- **RF8.** `docs/architecture/metricas.md` documenta RF1–RF7.

## 5. Criterios de aceptación
- Con 1 Hz sin pausas, NP, media, picos y TSS no cambian.
- Los casos de la tabla dan el valor real, con tests de muestreo irregular, 5 s, 30 s, pausas y `null`.
- TSS idéntico cuando la mediana de intervalos es ≤ 5 s.
- FC: 1 h a 165 ppm con tres paradas de 15 s da 165 en 60, 20, 15 y 10 min; una pausa que deje
  menos del 90 % de la ventana con pulso la invalida; 58 min no cuentan como 1 h.
- Sin cambios de interfaz. `npm run verify` en verde.

## 6. Cambios visibles esperados
Con grabación a 1 s, casi nada. Con grabación irregular o con pausas, pueden cambiar récords,
eFTP, perfil de potencia y VO2máx: bajan los que saltaban pausas y suben los que anulaban huecos.
En FC (récords y LTHR autodetectado, que al guardar reescribe zonas) la ventana pasa a medirse en
tiempo real: admite paradas con al menos un 90 % de segundos con pulso, ya no une los dos lados de
una pausa larga y exige la duración completa (antes bastaba un 90–95 %), así que algún pico de FC y
el LTHR pueden cambiar o no detectarse.
No se guarda nada en base de datos; se recalcula al cargar. No comprobado con datos reales.

## 7. Decisiones (con recomendación)
| # | Decisión | Recomendación | Alternativa |
|---|----------|---------------|-------------|
| D1 | Alcance | Detalle **y** récords/eFTP/VO2máx por picos: una sola implementación (regla B1) | Solo el detalle; los récords quedan mal |
| D2 | ¿Tocar la NP del TSS? | Sí, solo el umbral (`H` en vez de 10 fijo): el TSS cambia solo con mediana > 5 s | No tocarla; detalle y TSS siguen mal con muestreo grueso |
| D3 | Pausas en un pico | Cuentan como 0 (tiempo real). FC: caben si el 90 % de la ventana tiene pulso (ajuste aprobado el 2026-11-30) | Ventana solo sin pausas: se pierden picos largos en salidas con paradas |
| D4 | Resto de heurísticas por muestra (§3) | Fix aparte, después de B2 PR 2 | Incluirlas ahora (PR mayor y más choques) |
| D5 | Picos más cortos que el intervalo de muestreo (1s con muestras cada 30 s) | Mostrar el valor grabado, sin cambios de interfaz | Ocultarlos |
