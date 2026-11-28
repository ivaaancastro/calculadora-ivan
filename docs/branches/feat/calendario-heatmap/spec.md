# Spec B4 — Calendario: sin botón Forma, heatmap legible y día abreviado

- **ID:** spec-b4-calendario-heatmap
- **Autor:** sesión B4
- **Fecha:** 2026-11-28
- **Estado:** aprobada el 2026-11-28 (D1=A, D2=A, D3=B, D4=A, D5=A, D6=A)

## 1. Objetivo
Que el mapa de calor del Calendario se entienda sin explicación externa, quitar el botón «Forma»
y escribir el día abreviado junto a las fechas.

## 2. Contexto (visto en la app con datos simulados, 390 y 1440 px, claro y oscuro)
- El heatmap no tiene meses ni días: no se sabe qué fila o columna es cada fecha.
- La leyenda «Menos / Más» no dice de qué (es TSS) ni cuánto vale cada color.
- El nivel es relativo al día más cargado de las 26 semanas: un solo día enorme apaga el resto y
  el mismo color cambia de significado con el tiempo. El tinte de los días del mes usa otra
  referencia (el máximo del mes visible).
- El detalle es un `<title>` de SVG con la fecha `2026-06-13`; en táctil no existe.
- El botón «Forma» (solo desde 640 px) abre una gráfica flotante con CTL, ATL, TSB y rampa.
- Los días se escriben «LUN» en la cabecera (escritorio) y «1 LUN» en móvil, desde una lista
  propia (`calendarHelpers.WEEKDAYS`); los dos modales usan `toLocaleDateString` en formato largo.

Boceto: [`boceto.html`](boceto.html).

## 3. Requisitos
- **RF-1** Fuera el botón «Forma» y `PmcFloatingChart` (su único uso). La proyección sigue en la
  gráfica de evolución del Dashboard (7 días) y en el panel «Proy.» de cada semana. **Se pierden**
  la vista a 30 días y la curva de rampa.
- **RF-2** Título del heatmap con unidad («Carga diaria · TSS») y un `InfoPopover` «?» que explica
  qué es el TSS, qué significan los colores y qué es un cuadro vacío.
- **RF-3** Etiquetas de mes sobre las columnas y de día (Lun, Mié, Vie) a la izquierda; hoy marcado;
  días futuros sin relleno.
- **RF-4** Leyenda con escala numérica (según D1 y D2).
- **RF-5** Detalle de un día (según D4): «Sáb 13 jun · 22 TSS · 1 sesión · 2 h 29 m»; un día vacío,
  «Sáb 13 jun · Sin actividad». Con ratón, dedo y teclado (flechas; Escape cierra).
- **RF-6** Día abreviado con mayúscula inicial («Sáb 13») en las celdas del mes, en móvil y en las
  fechas de los modales del planificador y del visor («Sáb 13 jun»), todo desde `utils/dates.js`.
- **RF-7** Resumen accesible del heatmap actualizado (periodo, días con actividad y TSS total).

## 4. Decisiones del usuario

| # | Decisión | Opciones | Recomendación |
|---|----------|----------|---------------|
| D1 | Qué mide el color | **A** TSS del día · **B** tiempo entrenado · **C** selector TSS / tiempo | **A**: es la unidad de todo el Calendario. Un día con sesión pero sin TSS se pinta en el primer nivel. |
| D2 | Escala | **A** cortes fijos: 1–49, 50–99, 100–149, ≥ 150 TSS · **B** cortes según tus cuartiles · **C** como hoy, relativa al máximo | **A**: la leyenda se lee en números y un color significa siempre lo mismo. Con poca carga habitual se verán sobre todo los tonos claros. |
| D3 | Periodo | **A** 26 semanas (cuadros de 11 px) · **B** 16 semanas (cuadros de unos 16 px) · **C** 52 semanas con scroll horizontal | **B**: caben meses y días, y se puede acertar con el dedo en 390 px. |
| D4 | Detalle de un día | **A** tooltip flotante junto al cuadro · **B** línea fija bajo el mapa · **C** A y, además, pulsar lleva el calendario a ese mes | **A**. B tapa menos en móvil, pero no es el tooltip pedido. |
| D5 | Tinte de fondo de los días del mes | **A** misma escala que el heatmap · **B** se deja relativo al mes · **C** se quita | **A**: el mismo color significa lo mismo en toda la pantalla. |
| D6 | Dónde va el día abreviado en escritorio | **A** «Sáb 13» en cada celda y se quita la fila LUN…DOM · **B** «Sáb 13» en cada celda y la fila se queda · **C** solo la fila de cabecera, como hoy | **A**: va junto a la fecha sin repetirse. Se pierde la cabecera fija al bajar, que ya no hace falta. |

## 5. Criterios de aceptación
- [ ] No hay botón «Forma» ni gráfica flotante.
- [ ] El heatmap muestra unidad, meses, días, escala numérica y explicación.
- [ ] Cada día muestra su detalle con ratón, toque y teclado, sin salirse de la pantalla ni tapar
      la cabecera o la barra inferior.
- [ ] Sin scroll horizontal en 390 px; el mapa como control táctil mide ≥ 44 px (los cuadros
      sueltos no pueden: al arrastrar el dedo se recorre el mapa).
- [ ] Contraste AA en textos; los 5 niveles se distinguen en claro y oscuro.
- [ ] `npm run verify` en verde y CI < 5 min.

## 6. Fuera de alcance
Recortes de datos de B8a, el cálculo del TSS y del PMC, los tooltips de otras gráficas (B2) y el
texto recortado «días 1–15 del mes anterio…» en 390 px (anotado como seguimiento).
