# Spec: Un solo popover de información

## 1. Identificación
- **ID:** spec-popovers-info (bloque B5, Oleada 1)
- **Título:** Un solo popover de información, anclado al dato
- **Autor:** agente B5 (Claude Code)
- **Fecha:** 2026-11-27
- **Estado:** implementada (aprobada el 2026-11-27; PR a `develop` pendiente de revisión)

## 2. Objetivo
Un único componente `InfoPopover` para toda la información explicativa: anclado al dato, flotando por encima sin mover la página, con animación de entrada y de salida, usable con teclado y en el móvil. Sustituye a los dos actuales.

## 3. Contexto y justificación

Leído en el código de `develop` (`cb595b8`); los fallos no se han reproducido aún en el navegador.

### 3.1 Componentes actuales

| Componente | Dónde se usa | Problemas |
|---|---|---|
| `ui/InfoTooltip.jsx` | Prop `info` de `fitness/StatsCard` (7 tarjetas: FTP estimado, Perfil de potencia, Umbrales, Balance, Pronóstico, Volumen semanal, Potencial y récords); directo en `MmpAndEfCard` (4) y en `WeeklyVolumeAndFocusCard` (1 por fila de foco) | Sin portal ni colisiones: puede salirse de la pantalla o quedar recortado. La burbuja invisible sigue ocupando área de desplazamiento. `z-tooltip` (55) queda bajo el visor y el panel flotante. |
| `ui/MetricTooltip.jsx` | `activity/detail/DetailHero` (cifras y filas del libro) | `position:absolute` con coordenadas de ventana (se descoloca al desplazar). La clase `z-popover` **no existe** en Tailwind (sin `z-index`). Siempre debajo. Sin animación de salida ni seguimiento del desplazamiento. No devuelve el foco. En móvil es una hoja `Modal`, no está anclado. |

### 3.2 `title=` y `<title>` nativos

Los demás `title=` de `src/` son props de React (`EmptyState`, `SettingsRow`, tarjetas…), no atributos nativos.

| Sitio | Texto | Tipo | Propuesta |
|---|---|---|---|
| `CalendarMonthView` `WeekFigure` | «Fitness (CTL)», «Fatiga (ATL)», «Forma (TSB)» | Informativo | El bloque de cifras de la semana es **un** disparador del popover, con los tres nombres |
| `CalendarMonthView` «Proy.» | «Valores proyectados» | Informativo | Se dice dentro de ese mismo popover |
| `CalendarMonthView` ✓ | «Plan completado» | Informativo, dentro de una tarjeta pulsable | Texto para lector de pantalla; sin popover (no anidar controles) |
| `DurationInput` | «HH:MM:SS» | Pista de formato | Nombre accesible del grupo; sin popover |
| `MmpAndEfCard` nombre dentro del tooltip de gráfica | nombre truncado | Inservible (el tooltip no recibe puntero) | Se quita |
| `HistoryList` nombre truncado | nombre completo | Ayuda de texto cortado; la fila ya abre la actividad | Se queda |
| `CalendarMonthView` «+», `CalendarPage` mes ant./sig., `DetailHeader` volver/eliminar, `AddActivityModal` cerrar, `PlannerModal` importar | nombre de la acción | Etiqueta de botón | Ver D5 |
| `Navbar` cambiar tema | acción | Etiqueta de botón (bloque B3) | No se toca |
| `WorkoutViewerModal` segmentos de zona | «Z2 — 10m» | Gráfica | Fuera (D2) |
| `ActivityHeatmap` `<title>` por celda | fecha y TSS | Gráfica, la rediseña B4 | Fuera |

### 3.3 Tooltips de gráfica (ver D2)
`ui/ChartTooltip` y `chartTooltipStyle` (Recharts: detalle, Salud, tarjetas de Rendimiento), el readout de `EvolutionChart`, el cursor sincronizado de `SyncedAreaTrack` y el hover de `PmcFloatingChart` (B4 lo quita). Siguen al cursor sobre una serie: es otro comportamiento.

## 4. Requisitos funcionales

- [x] **RF1 — Un componente.** `ui/InfoPopover.jsx` + `infoPopoverClasses.js`. Sin hijos, pinta el botón «?» de hoy (nombre accesible «Más información sobre …»). Con hijos, todo el hijo es el disparador, sin icono (como hoy en el detalle). Props: `title` (opcional), `content` (texto o nodos), `label`, `children`.
- [x] **RF2 — Flota sin mover la página.** Portal en `body`, `position: fixed`. Abrir o cerrar no cambia la posición de ningún elemento ni el tamaño desplazable del documento. No bloquea el desplazamiento.
- [x] **RF3 — Anclado y dentro de la pantalla.** Encima o debajo del disparador según quepa (preferencia: encima), desplazado en horizontal para dejar ≥ 8 px a cada borde, respetando las áreas seguras y la barra inferior; flecha apuntando al disparador. Ancho `min(288px, 100vw − 16px)`; si el texto no cabe en alto, desplaza por dentro. Se recoloca al desplazar o cambiar el tamaño y se cierra si el disparador deja de verse (también al cambiar de pantalla en el carrusel móvil o de ruta).
- [x] **RF4 — Capa.** Nuevo token `--z-popover` por encima de hojas, visor, panel flotante y controles de Leaflet (400) y por debajo de los avisos (9999).
- [x] **RF5 — Apertura y cierre.** Clic, toque, Enter o Espacio alternan (con ratón, además, el botón «?» abre al pasar por encima tras 150 ms; las cifras no). Cierran: Escape, tocar fuera, salir con Tab y el propio disparador. Solo uno abierto a la vez. Un toque dentro del popover no activa gestos ni clics de lo que hay debajo (los eventos de React atraviesan el portal: se detienen).
- [x] **RF6 — Teclado y lector de pantalla.** Disparador con `aria-expanded` y `aria-controls`; panel `role="dialog"` no modal con nombre accesible. Al abrir, el foco pasa al panel; al cerrar con Escape o Tab, vuelve al disparador (con Tab continúa desde él); al tocar fuera no se roba el foco. Escape dentro de un modal cierra solo el popover.
- [x] **RF7 — Animación.** Entrada: opacidad y escala 0,96 → 1 desde el lado del ancla, `--dur-base`. Salida: la inversa, `--dur-fast`, desmontando al terminar. Con `prefers-reduced-motion`, solo opacidad. Solo `opacity` y `transform` (`lint:motion` en 0).
- [x] **RF8 — Móvil.** Zona táctil ≥ 44 px en puntero grueso; el mismo popover anclado (ver D3).
- [x] **RF9 — Sustitución completa.** Todas las llamadas migradas con los textos actuales sin cambios; `InfoTooltip`, `MetricTooltip`, sus recetas, sus tokens `--tooltip-info*` y la clase `z-popover` suelta desaparecen; ambos componentes entran en `scripts/ui-retired.json`.
- [x] **RF10 — `title=`.** Se aplica la tabla 3.2.
- [x] **RF11 — Documentación.** `docs/design/forma.md`: primitiva `InfoPopover`, cuándo usarla (y cuándo no: acciones, gráficas, texto truncado) y su API, para B2 y B4.

### Fuera de alcance
Tooltips de gráfica (D2), heatmap, botón «Forma» y `PmcFloatingChart` (B4), tema (B3), motores de cálculo (B1), textos nuevos o reescritos, y el `Modal` (se sigue usando donde ya se usa).

## 5. Criterios de aceptación
- [x] `grep` en `src/` no encuentra `InfoTooltip` ni `MetricTooltip`.
- [x] A 390 y 1440 px, abrir cualquier popover no mueve nada (`scrollWidth`/`scrollHeight` y cajas vecinas iguales) y el panel queda entero dentro de la pantalla, también tras desplazar.
- [x] Teclado completo (Tab, Enter, Escape, retorno del foco) y toque (abrir, cerrar fuera) probados.
- [x] Salida animada; sin animación de escala con movimiento reducido.
- [ ] `npm run verify` en verde (hecho); CI en verde en < 5 min (se comprueba en el PR).
- [ ] Capturas antes/después a 390 y 1440 px, claro y oscuro, en el PR. No adjuntas: revisión visual parcial en el navegador integrado (ver `tasks.md`).

## 6. Diseño técnico
- **Nuevo:** `src/components/ui/InfoPopover.jsx`, `infoPopoverClasses.js`, `popoverPosition.js` (función pura: rectángulos y ventana → posición, lado y flecha; ver D1).
- **Se borran:** `ui/InfoTooltip.jsx`, `infoTooltipClasses.js`, `ui/MetricTooltip.jsx`, `metricTooltipClasses.js`.
- **Llamadas:** `fitness/StatsCard`, `fitness/MmpAndEfCard`, `fitness/WeeklyVolumeAndFocusCard`, `activity/detail/DetailHero` (la lectura de `getActivityMetricDescription` sube aquí), `calendar/CalendarMonthView`, `calendar/DurationInput`.
- **Tema:** `tokens.css` (`--z-popover`; fuera `--tooltip-info*`) y `tailwind.config.js` (`z-popover`, keyframes `popover-in`/`popover-out`). Cambios mínimos para no chocar con B3.
- **Hooks, servicios, store, rutas, base de datos:** ninguno.
- **Dependencias:** B1 en `develop` antes de tocar código (edita las tarjetas de Rendimiento y `CalendarMonthView`).

## 7. Pruebas
- **Unitarias:** `popoverPosition` (voltear, desplazar, bordes, áreas seguras); `uiInfoPopover` (sustituye a `uiInfoTooltip` y `uiMetricTooltip`); `shellTokens` (nueva capa).
- **Integración:** `activityDetailMetricTooltip` → `activityDetailInfoPopover`.
- **E2E (DOM, sin capturas):** `e2e/popovers.spec.js`, escritorio y móvil: no mueve la página, dentro de pantalla, teclado, toque, objetivo ≥ 44 px. `e2e/support/metrics.js` ignora `[data-info-popover]`.
- **Verificación:** `AGENTS.md` §8 bis; revisión visual en el navegador integrado (puerto 5183; E2E local, si hace falta, `E2E_PORT=5283`).

## 8. Decisiones (aprobadas el 2026-11-27)

**D1 = A, D2 = A, D3 = A, D4 = B, D5 = A**, y un popover por semana para las cifras del Calendario. Aprobación del usuario transmitida por la sesión PM («Apruebo las cuatro»).

| | Pregunta | Opciones | Recomendación |
|---|---|---|---|
| **D1** | ¿Cómo se coloca? | **A)** Portal + función propia de ~80 líneas, sin dependencias. **B)** `@floating-ui/react`: más robusto en casos raros, dependencia nueva. (La API nativa de anclado CSS se descarta: aún no es fiable en iPhone.) | **A** |
| **D2** | ¿Tooltips de gráfica? | **A)** Fuera de B5, se tratan en B2. **B)** Unificarlos aquí (mayor, choca con B1 y B2). | **A** (también la de la PM) |
| **D3** | ¿En móvil? | **A)** Popover anclado, igual que en escritorio. **B)** Mantener la hoja inferior del detalle (decisión de 2026-11-18) y usarla en todos. | **A**: cumple «anclado al dato» y es un solo comportamiento |
| **D4** | ¿Abrir al pasar el ratón? | **A)** No: solo clic, toque o teclado. **B)** Además, con ratón y tras 150 ms, solo en el icono «?». | **B**: no se pierde lo que hoy hace el «?»; las cifras del detalle no saltan solas |
| **D5** | `title=` de los botones de icono | **A)** Se quedan (ya tienen nombre accesible; dan pista con ratón). **B)** Se quitan. | **A** |

La columna «Recomendación» es la opción elegida en todas.

---
Versión: 0.2.0 — 2026-11-27
