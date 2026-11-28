# Tareas B4 — Calendario

Spec aprobada el 2026-11-28 (D1=A, D2=A, D3=B, D4=A, D5=A, D6=A).

- [x] 1. Quitar el botón «Forma» y `PmcFloatingChart` (línea base de colores y `e2e/metrics`)
- [x] 2. Escala común: `heatmapGrid.js` y `calendarLoad.js`
- [x] 3. `ActivityHeatmap`: título, explicación, ejes, leyenda, tooltip con ratón, dedo y teclado
- [x] 4. Día abreviado: `dates.js`, celdas del mes y modales
- [x] 5. Pruebas unitarias y E2E
- [x] 6. Revisión visual (390 y 1440, claro y oscuro)
- [x] 7. Actualizar con `develop`, documentación y `npm run verify`
- [ ] 8. PR a `develop`

## Notas
- Revisión visual con Playwright y datos simulados; las capturas no van al repositorio.
- La leyenda dice «1–49»; «Sin sesión» es el cuadro gris.
- `e2e/metrics`: el Calendario no enseña las cifras de hoy sin la gráfica flotante; se comprueba
  `TSB = CTL − ATL` en cada semana.

## Revisión del PR #183 (sesión PM)
- [x] Arrastrar por el mapa cambiaba de pestaña en móvil (`data-no-swipe`, E2E con arrastre real)
- [x] El detalle se cortaba en la tarjeta (el área se limita a los contenedores que recortan)
- [x] Mes cortado en la última columna
- [x] Izquierda/derecha en un borde ya no cambia de día de la semana
- [x] `aria-live` solo anuncia con teclado o toque
