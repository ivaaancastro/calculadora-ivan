# Tareas: Detalle de actividad (B2)

Spec y plan aprobados por el usuario el 2026-11-28 (D1–D7, opción A).

## PR 1 · Estructura (`feat/detalle-actividad`)
- [x] Fecha con día abreviado (RF5)
- [x] Pestaña «Detalle» fuera; VI en las cifras; sin eficiencia, FC máxima ni perfil metabólico (RF1, D3)
- [x] Zonas, picos de potencia y subidas como tarjetas v2; borrar `DataTab` (RF3, RF4, RF18)
- [x] «Intervalos» con tokens y cabecera corregida (RF19)
- [x] Nuevo orden y mapa fijo (RF2, D1, D2)
- [x] Tests y E2E
- [x] `verify`, capturas antes/después, CHANGELOG, MEMORY y PR

## PR 2 · Gráficas (`feat/detalle-graficas`)
- [x] `chartSeries.js` y remuestreo del tramo (RF14)
- [x] «Pico W», «Pico FC» y demás picos desde la serie completa: antes salían de la reducida
- [x] Cursor único, eje X, escalas y lecturas (RF6, RF8, RF16; D4, D5)
- [x] Zoom por arrastre, pellizco, teclado, restablecer y resumen; borrar `ZoomRange` (RF9–RF13, RF15)
- [x] Mapa → gráficas y tramo resaltado (RF7; D6)
- [x] Marco único de tooltip (D7)
- [x] `e2e/detail-charts`, `verify`, capturas y PR

Notas del PR 2:
- D7 pidió no editar Salud ni Rendimiento; con el tooltip claro hubo que cambiar **solo las clases de color** del contenido de `fitness/MmpAndEfCard`.
- Sin cambios en `e2e/support/mockApp.js`.
- Sin probar en un móvil real: pellizco y arrastre sobre el mapa (cubiertos con toques de Chromium en `e2e/detail-charts`).
