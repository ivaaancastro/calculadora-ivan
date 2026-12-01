# Spec: Detalle de actividad

## 1. Identificación
- **ID:** spec-detalle-actividad (bloque B2, Oleada 2)
- **Título:** Una sola pantalla de análisis, con zoom y cursor sincronizado
- **Autor:** agente B2 (Claude Code)
- **Fecha:** 2026-11-28
- **Estado:** en curso (aprobada el 2026-11-28, D1–D7 opción A)

## 2. Objetivo
Que el detalle se lea de arriba abajo (cifras, recorrido y gráficas, zonas, valoración), sin la pestaña «Detalle», y que gráficas y mapa funcionen como un solo instrumento: señalar en cualquiera mueve todos, y se amplía arrastrando o pellizcando.

## 3. Contexto

Revisado en `develop` (`33f6670`): código y capturas a 1440 y 390 px con los datos simulados de `mockApp.js`.

| Hoy | Problema |
|---|---|
| Análisis: héroe → Impacto y Coach → gráficas | Las gráficas quedan por debajo de la primera pantalla |
| Pestaña «Detalle» (`DataTab`) | Zonas, ascensiones y picos escondidos; estilo anterior al design system v2 |
| Zoom con dos deslizadores | Impreciso; en móvil cada uno mide unos 80 px de ancho |
| El zoom recorta la serie ya reducida a ~600 puntos | Al ampliar no aparece más detalle |
| Cursor: gráfica → gráficas y mapa | El mapa no mueve las gráficas, y al bajar a las gráficas ya no se ve |
| Gráficas sin eje X ni escala | No se sabe en qué kilómetro ni entre qué valores se está |
| Fecha «sábado, 13 de jun de 2026» | Se pide el día abreviado |
| «Métricas de Eficiencia» repite IF y EF; la barra de EF está fija al 70 % | Dato duplicado y barra sin significado |
| «Perfil metabólico»: grasas = 100 − IF·100 | Cifra sin fundamento, más textos genéricos de recuperación |
| «Hitos»: «Pico 5m 0 w» cuando no se puede calcular | Un cero que no es un dato |

## 4. Requisitos funcionales

### 4.1 Estructura
- [ ] RF1. Pestañas: «Análisis», «Mapa» (con GPS) e «Intervalos». Desaparece «Detalle».
- [ ] RF2. Las gráficas van **antes** de «Impacto del entrenamiento» y «Coach insights».
- [ ] RF3. Todo lo que se conserve de «Detalle» pasa a Análisis, en el orden de **D2**, con el design system v2 (`Card`, `Stat`, tokens) y la matriz por deporte actual (`SPORT_BLOCKS`).
- [ ] RF4. Un bloque sin datos no se pinta (sin subidas, no hay tarjeta vacía; un pico no calculable no sale como 0).
- [ ] RF5. Junto a la fecha, día abreviado con `formatDayShort(…, { year: true })` y mayúscula inicial: «Sáb 13 jun 2026».

### 4.2 Cursor sincronizado
- [x] RF6. Pasar el ratón o el dedo por cualquier gráfica mueve la línea en todas, las lecturas y el punto del mapa.
- [x] RF7. Lo mismo desde el mapa (incluida la pestaña «Mapa» y el mapa del recorrido): se elige el punto del recorrido más cercano. Si la ruta pasa dos veces por el sitio, gana el más próximo en el tiempo al punto anterior. Gesto táctil según **D6**.
- [x] RF8. El cursor sigue fuera del estado de la página (un repintado por fotograma como máximo).

### 4.3 Zoom
- [x] RF9. Se eliminan los deslizadores.
- [x] RF10. Ratón: arrastrar en horizontal sobre una gráfica marca un tramo y amplía todas. Un clic sin arrastre solo fija el cursor.
- [x] RF11. Táctil: un dedo en horizontal recorre el cursor, en vertical desplaza la página; **dos dedos** amplían y desplazan el tramo. El pellizco sobre las gráficas no hace zoom de la página.
- [x] RF12. Botón «Restablecer» (≥ 44 px), visible solo con zoom, y se queda a la vista al desplazar. Doble clic también restablece.
- [x] RF13. Teclado: con el foco en las gráficas, ←/→ mueven el cursor, +/− amplían y Esc restablece.
- [x] RF14. Al ampliar se vuelve a muestrear el tramo desde los datos completos (más detalle real). Tramo mínimo: 30 s.
- [x] RF15. Con zoom, el mapa resalta el tramo y la cabecera muestra su resumen: duración, distancia y medias (D5). Los picos fuera del tramo restablecen el zoom al pulsarlos. Como quedó: duración y distancia del tramo en el pie fijo (con «Restablecer») y las medias en la cabecera de cada pista; fuera del tramo ampliado las pistas no muestran lectura.

### 4.4 Gráficas
- [x] RF16. Eje X compartido según **D4**; en cada pista, mínimo y máximo legibles y línea de la media.
- [x] RF17. Lectura y tooltips según **D5** y **D7**.
- [ ] RF18. Zonas: barras horizontales con tiempo, porcentaje y rango **visibles** (FC, ritmo y potencia), sin depender de un tooltip.
- [ ] RF19. Colores de `tokens.css` (paleta «Neón profundo»); se quitan los colores sueltos (`slate`, `zinc`, `rose`, `indigo`…) de los bloques movidos y de «Intervalos» (corrige también la cabecera «V EL»).

### Fuera de alcance
- Motores de cálculo (potencia, NP, picos, subidas, impacto, Coach): no cambian.
- Recortes de datos de B8a, Calendario, heatmap, auto-sync, lenguaje y glosario (B6).
- Contenido de «Intervalos» y de «Mapa» (salvo RF7 y el resaltado del tramo).

## 5. Decisiones para el usuario

### D1 · ¿Cómo se ve el mapa mientras se miran las gráficas?
- **A (recomendada): un solo mapa, fijo.** Título y cifras a todo el ancho; en escritorio, gráficas a la izquierda y mapa fijo a la derecha; en móvil, el mapa se queda pegado arriba (≈ 200 px) mientras se recorren las gráficas. Cambia el héroe aprobado en la Capa 6.
- **B:** el héroe se queda como hoy y aparece un mini-mapa flotante cuando el grande sale de pantalla. Tapa parte de las gráficas.
- **C:** sin cambios de disposición. La sincronía casi no se ve en móvil.

```
A · escritorio                          A · móvil
┌ Ciclismo · Sáb 13 jun 2026 ────────┐  ┌ título y cifras ┐
│ Salida larga   67 km  2h29  27 km/h│  ├─────────────────┤
├───────────────────────┬────────────┤  │ MAPA (fijo) ●   │
│ Velocidad   ╱╲__╱╲    │            │  ├─────────────────┤
│ FC          ╱──╲_     │  MAPA ●    │  │ 23:30 · 10,8 km │
│ Potencia    ╱╲╱╲      │  (fijo)    │  │ Velocidad ╱╲│_  │
│ Altitud     ___╱──    │            │  │ FC        ╱─│╲  │
│ km 0 ─────│───── 67   │            │  │ Potencia  ╱╲│╱  │
└───────────────────────┴────────────┘  └─────────────────┘
```
Sin GPS, las gráficas ocupan todo el ancho.

### D2 · Orden de «Análisis»
- **A (recomendada):** primero lo medido, después la valoración:
  cabecera → gráficas → zonas → potencia (picos y variabilidad, solo bici) → subidas (solo bici) → impacto y Coach.
- **B:** cabecera → gráficas → impacto y Coach → zonas → potencia → subidas.

### D3 · Contenido repetido o dudoso de «Detalle»
Al juntar todo en una pantalla, IF y EF saldrían dos veces.
- **A (recomendada):** quitar la tarjeta «Métricas de Eficiencia» (VI pasa a las cifras de la cabecera, con su explicación), quitar «FC máxima» de los hitos (ya está en «Pico FC») y **quitar «Perfil metabólico»**, porque sus porcentajes y textos no salen de ningún modelo.
- **B:** quitar solo los duplicados y conservar «Perfil metabólico» al final.
- **C:** mover todo tal cual.

### D4 · Eje horizontal
- **A (recomendada):** distancia por defecto, con selector «Distancia · Tiempo»; sin distancia (rodillo, fuerza), tiempo.
- **B:** siempre tiempo.
- **C:** distancia sin selector.

### D5 · Cómo se leen los valores
- **A (recomendada):** cada pista muestra su valor en su cabecera (como hoy) y la línea lleva una etiqueta con tiempo y km. Nada tapa la curva ni queda bajo el dedo. Con zoom, la cabecera de cada pista da la media del tramo.
- **B:** una caja flotante junto al cursor con todos los valores. Más parecida a un tooltip clásico; en móvil tapa las gráficas.

### D6 · El dedo sobre el mapa
En el móvil, arrastrar ya mueve el mapa.
- **A (recomendada):** si el arrastre empieza sobre la ruta, recorre el cursor; si empieza fuera, mueve el mapa. Dos dedos, zoom del mapa.
- **B:** tocar la ruta fija el punto; arrastrar siempre mueve el mapa.
- **C:** en «Análisis» el mapa queda fijo (no se mueve) y cualquier arrastre recorre la ruta; para moverlo, pestaña «Mapa».

### D7 · Alcance de los tooltips
- **A (recomendada):** un único marco en `ui/ChartTooltip`, claro u oscuro según el tema. Afecta al detalle, a **Salud** (`health/HistoryTrendChart`) y a **Rendimiento** (`fitness/{EstimatedFtpCard,WeeklyVolumeAndFocusCard,PowerProfileCard,MmpAndEfCard}`) sin editar esas pantallas ni su contenido (al implementarlo hubo que adaptar las clases de color del contenido de `MmpAndEfCard`, que daban por hecho un fondo oscuro). El Dashboard no se ve afectado (su gráfica no tiene tooltip).
- **B:** solo cambia el detalle; Salud y Rendimiento siguen como hoy.

## 6. Criterios de aceptación
- [ ] No existe la pestaña «Detalle» y nada de lo conservado se ha perdido (según D3).
- [ ] En «Análisis», las gráficas preceden en el DOM a Impacto y Coach.
- [x] Señalar en una gráfica mueve el punto del mapa, y señalar en el mapa mueve las gráficas (ratón y táctil).
- [x] Arrastrar y pellizcar amplían todas las pistas; «Restablecer» vuelve al total.
- [ ] La fecha del héroe muestra el día abreviado.
- [ ] Cada métrica aparece una sola vez en la pantalla.
- [x] 390 y 1440 px, claro y oscuro: sin desbordamiento, sin solapes, objetivos táctiles ≥ 44 px.
- [ ] `npm run verify` en verde y CI < 5 min.

## 7. Diseño técnico
- **Componentes:** `activity/detail/*` (nuevo `ZonesCard`, `PowerCard`, `ClimbsCard`; se borra `DataTab`), `activity/ActivityMap.jsx`, `pages/ActivityDetailPage.jsx`.
- **Zoom y cursor:** un gestor de eventos de puntero sobre la pila de pistas y una sola línea de cursor superpuesta (sin repintar Recharts al moverla). Lógica pura (píxel → muestra, tramo, pellizco, punto más cercano) en módulos con tests.
- **Series:** la construcción de `chartData` sale de `hooks/useActivityMetrics.js` a `activity/detail/chartSeries.js`, para muestrear el tramo y dar distancia y segundos numéricos. **Toca un hook fuera de la lista de B2** (mismas fórmulas, solo lo usa el detalle): avisado a la PM.
- **Compartidos:** `charts/ZoomRange.jsx` y `charts/sliceRange.js` solo los usa el detalle: se borran (con su test en `chartsForma.test.jsx`). `ui/ChartTooltip` conserva su API (`variant`, `className`, `children`).
- **Utilidades:** `utils/activityMetricsBySport.js` (quitar la pestaña `data`; añadir VI según D3). Sin base de datos ni store.

## 8. Pruebas
- **Unitarias:** series y remuestreo, tramo de zoom, pellizco, punto más cercano en la ruta, pestañas y métricas por deporte, `ChartTooltip`.
- **Integración:** `ActivityDetailPage`, `activityDetailBySport`.
- **E2E:** `e2e/detail-by-sport` (adaptado), `detail-map` y nuevo `detail-charts` (arrastre, restablecer, sincronía en los dos sentidos, orden, pellizco en el proyecto `mobile`).
- **Visual:** capturas antes y después a 390 y 1440 px, claro y oscuro, en cada PR.

## 9. Hallazgo fuera de alcance
Los picos de potencia, NP y VI cuentan **muestras** como si fueran segundos (`useActivityMetrics.js`, `getBestPower` y media móvil de 30). Con grabación que no sea de 1 muestra por segundo salen mal (en los datos simulados, 0 W a partir de 5 min, y «Pico 1m» corresponde a 30 min). Es cálculo: se propone un `fix` aparte.
