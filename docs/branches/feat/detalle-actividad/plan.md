# Plan: Detalle de actividad (B2)

Derivado de [spec.md](spec.md). Aprobado el 2026-11-28; progreso en [tasks.md](tasks.md).

## Entrega: dos PR a `develop`, en orden

### PR 1 · Estructura (`feat/detalle-actividad`)
1. Fecha con día abreviado (RF5).
2. Zonas, potencia y subidas como tarjetas v2; borrar `DataTab` y la pestaña (RF1, RF3, RF4, RF18, RF19; D3).
3. Nuevo orden y disposición de «Análisis» (RF2; D1, D2).
4. Adaptar tests de integración y `e2e/detail-*`. `verify`, capturas, PR y parar.

### PR 2 · Gráficas (`feat/detalle-graficas`, desde `develop` con el PR 1)
1. `chartSeries.js` y remuestreo del tramo (RF14).
2. Cursor único, eje X, escalas y lecturas (RF6, RF8, RF16; D4, D5).
3. Zoom por arrastre, pellizco, teclado, restablecer y resumen; borrar `ZoomRange` (RF9–RF13, RF15).
4. Mapa → gráficas y tramo resaltado (RF7; D6).
5. Marco de tooltip (D7).
6. `e2e/detail-charts`, `verify`, capturas, PR y parar.

Cada PR: actualizar con `develop` y solo entonces `CHANGELOG.md` y `MEMORY.md`.

## Ficheros compartidos o fuera de la lista de B2

| Fichero | Cambio | PR |
|---|---|---|
| `e2e/support/mockApp.js` | Streams de 1 muestra por segundo en la actividad del detalle y una subida, solo si no altera otros E2E | 2 |
| `playwright.config.js` | Añadir `detail-charts` a `MOBILE_SPECS` | 2 |
| `src/styles/tokens.css` | Sombra o token del marco de tooltip, si hace falta (D7) | 2 |
| `tailwind.config.js`, `ui/index.js` | Sin cambios previstos | — |
| `ui/ChartTooltip.jsx`, `chartTooltipClasses.js` | Marco único (D7); afecta a Salud y Rendimiento | 2 |
| `hooks/useActivityMetrics.js` | Sacar la construcción de `chartData`; fórmulas intactas | 2 |
| `utils/activityMetricsBySport.js` | Quitar la pestaña `data`; VI en las cifras (D3) | 1 |
| `e2e/layout`, `e2e/mobile`, `e2e/metrics` | Solo si citan «Detalle» o cambian por la disposición | 1 |

## Coordinación
- **B4:** no se toca Calendario ni heatmap. Si B4 usa `ChartTooltip`, la API no cambia.
- **Fix auto-sync:** sin ficheros comunes.
- **B6:** hereda los textos de las tarjetas movidas.

## Verificación
`npm run verify`; E2E local solo de los specs que se escriben, con `E2E_PORT=5286`; dev en 5186. Pellizco y arrastre en el mapa conviene probarlos además en un móvil real antes de mergear el PR 2.
