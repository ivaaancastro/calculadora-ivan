# Forma — sistema de diseño

Reglas para diseñar y revisar pantallas (spec `docs/branches/feat/capa6-v2-premium/spec.md`,
RF-D1, RF-D3, RF-D5 y RF-D6). Los valores viven en el tema (`tailwind.config.js`,
`src/styles/tokens.css`); las primitivas, en `src/components/ui/` (exportadas en `ui/index.js`).
Si una pantalla necesita algo que no está aquí, se añade aquí primero.

## 1. Espacio y rejilla

| Qué | Móvil | Escritorio | Clase |
|---|---|---|---|
| Escala | múltiplos de 4 y 8 px | igual | `gap-2`, `gap-4`, `p-4`, `p-6`… (nada de `p-[13px]`) |
| Entre secciones | 32 px | 48 px | `gap-section md:gap-section-lg` (o `space-y-…`) |
| Padding de tarjeta | 16 px | 24 px | `p-card md:p-card-lg` |
| Márgenes laterales | 16 px | centrado | `px-4` |
| Ancho máximo | — | 1200 px | `max-w-content mx-auto` |
| Columnas | una | las que pida el contenido | `md:grid-cols-…` |

- Nada de huecos vacíos: si una columna se queda sin contenido, la rejilla se recompone.
- Una sola receta de tarjeta (`<Card>`), **nunca una tarjeta dentro de otra**. Para separar
  dentro de una tarjeta: filetes (`divide-y divide-hairline`) o espacio.

## 2. Jerarquía de cada pantalla

1. **La pregunta principal** («¿cómo estoy?», «¿qué hice este mes?») la responde el `Hero`: una
   cifra protagonista, su variación, un chip de estado y una frase.
2. **Métricas clave**: una rejilla de `Stat`.
3. **Detalle plegable**: gráficas, tablas y explicaciones, plegadas en móvil si son largas.

### Un dato, un sitio (RF-D1)
Cada métrica aparece **una vez** por pantalla, donde mejor se entiende. Si hace falta en otro
bloque, se enlaza o se resume sin repetir la cifra. La cifra principal lleva
`data-metric="<clave>"` (las primitivas lo ponen con la prop `metric`): el E2E
`e2e/metrics.spec.js` falla si una clave se ve dos veces (helper `e2e/support/metrics.js`).
Lo que no se ve no cuenta: pestañas fuera de pantalla, popovers, tooltips y el readout de un gráfico
mientras no se pasa el cursor (debe estar oculto, no mostrar «hoy»).

Claves en uso: `ctl`, `atl`, `tsb`, `acwr`, `ramp`, `vo2max` (`vo2max-run`, `vo2max-bike` en
las subtarjetas), `load7`, `hrv`, `rhr`, `recovery`, `sleep`, `activities`, `impact`.

### Un nombre por concepto (B6, RF-2)
Nombres, siglas, unidades y explicaciones salen de `src/utils/glossary.js`; no se escriben a mano
en un componente. La cifra se presenta con `titled(id)` («Fitness (CTL)»); en leyendas y huecos
pequeños basta el nombre. «Forma» es la marca y el TSB; las pantallas son «Inicio» y «Rendimiento».
Unidades: FC `lpm`, cadencia `ppm` (carrera) y `rpm` (bici). Zonas: `utils/zones.js`.
`glossary.test.js` falla si vuelve un nombre retirado.

«Un dato, un sitio» también vale entre pantallas: un mismo dato no recibe dos nombres ni dos
valoraciones.

### Cada control junto a lo que cambia (RF-D3)
Un selector (rango, pestañas, deporte, zoom) va en la **cabecera del bloque que controla**,
igual en móvil y escritorio. Nunca en el héroe si no cambia la cifra del héroe.

## 3. Detalle de actividad (como Strava)

- Cabecera a todo el ancho (título, fecha con día abreviado y cifras); debajo, el recorrido.
- Escritorio: gráficas a la izquierda y un solo mapa fijo a la derecha. Móvil: el mapa queda pegado arriba mientras duran las gráficas (no con menos de 520 px de alto, donde las taparía).
- Orden: cifras → gráficas → zonas → picos de potencia y subidas (bici) → impacto y Coach. Lo medido antes que la valoración.
- Un bloque sin datos no se pinta.
- Una sola barra con volver, pestañas y borrar (borrar dentro de un menú o como botón de icono con `aria-label`).
- El cursor de las gráficas vive en un almacén con rAF (`detail/cursorStore.js`): moverlo no repinta la página ni el mapa (RF-C5).
- El cursor es único entre gráficas y mapa. El zoom se hace con arrastre, pellizco o teclado (sin deslizadores) y «Restablecer» acompaña al eje, fijo al pie de la tarjeta.
- Tooltip de gráfica: un solo marco (`ui/ChartTooltip` / `chartTooltipStyle`), claro u oscuro según el tema; su contenido usa tokens (`text-ink`, `bg-surface-2`), nunca colores para fondo oscuro.

## 4. Listas

- Filas de **≥ 56 px**; objetivo táctil ≥ 44 px.
- La acción destructiva, en un menú (no una papelera en cada fila).
- Cifras alineadas a la derecha y tabulares (`tabular-nums`).

### Ajustes
Una receta de sección (`pages/profile/SettingsSection.jsx`): grupo con cabecera, tarjeta, filas de 56 px y bloques; las acciones destructivas van juntas en una **zona de peligro** separada al final de Seguridad.

## 5. Tipografía y color

- **Inter** para la interfaz; **JetBrains Mono** (`font-mono`, `Stat mono`) para metadatos y
  cifras secundarias (fechas, unidades, ritmos en tablas).
- Cifras siempre tabulares. Escala mínima de 11 px (`npm run lint:type`).
- **Mayúsculas espaciadas solo en eyebrows** (etiqueta encima de una cifra o sección). Títulos y
  cuerpo, en frase.
- **Color solo con significado**: una métrica, un color; estado (bien, vigilar, mal); acción. Una
  cifra neutra va en `text-ink`.

### Métricas de carga

| Métrica | Nombre en pantalla | Token (gráfica / punto) | Texto | `data-metric` |
|---|---|---|---|---|
| CTL | **Fitness (CTL)** | `metric-ctl` | `text-metric-ctl-ink` | `ctl` |
| ATL | **Fatiga (ATL)** | `metric-atl` | `text-metric-atl-ink` | `atl` |
| TSB | **Forma (TSB)** | `metric-tsb` | `text-metric-tsb-ink` | `tsb` |
| Rampa | **Rampa** (pts/sem) | `chart-pmc-ramp` | `chart-pmc-ramp-ink` | `ramp` |

El estado de forma (TSB) usa `form-peak`, `form-productive`, `form-overload` y `form-critical`
(chip del `Hero`, colores de `Delta`). En JS, los mismos valores salen de `chartTheme.js`.

### Mapa de carga (Calendario)
`charts/ActivityHeatmap` y el tinte de los días del mes comparten escala (`loadLevel` en
`utils/heatmapGrid.js`): cortes fijos de carga 50, 100 y 150 sobre `--chart-tss`. El mapa entero es
un solo control (los cuadros no llegan a 44 px): ratón, arrastre del dedo y flechas; su detalle es
propio, no `InfoPopover`, no tapa la cabecera ni la barra inferior ni se sale de la tarjeta.
Cualquier control que se arrastre en horizontal lleva `data-no-swipe` para el carrusel móvil.

### Resúmenes por deporte (B7)
Todo resumen de un periodo (historial, Dashboard, mes y semana del Calendario) va en este orden:
**tiempo**, sesiones y **distancia por deporte** y, al final y en pequeño, la carga. Nunca se suman
kilómetros de deportes distintos ni se mezcla lo planificado con lo realizado. La gráfica de
volumen sigue la regla: barras = horas, línea = carga (eje propio).

- Las filas salen de `summarizeBySport` (`utils/activityGroups.js`): de más a menos tiempo, tres
  deportes y, si sobra uno, su propia fila; si sobran varios, «Otros» sin distancia.
- Se pintan con `common/SportSplit` (`rows`, `showTime`, `layout` `inline | stack`). Con un solo
  deporte no repite el desglose: queda su distancia. La distancia solo se escribe si es mayor que 0.
- Colores de punto y barra: `common/sportDot.js`. Distancias: `formatKm`.
- Un dato, un sitio: en Actividades, desde 1280 px el reparto vive en el panel lateral. El panel
  existe si el historial completo tiene varios deportes: filtrar o buscar no cambia la rejilla.
- Las cifras de tiempo no se parten (`whitespace-nowrap`).

### Marca
Siempre `common/BrandMark` (símbolo + «Forma»; `symbolOnly` donde el título ya nombra la pantalla).
El símbolo usa `--brand`, `--brand-ink` y `--brand-accent`, iguales en claro y oscuro; no se recolorea
ni se sustituye por un icono. En la cabecera de la app, a la izquierda, y en móvil solo el símbolo.
Los ficheros de `public/` no se editan a mano: `node scripts/brand-assets.mjs`.

## 6. Movimiento

- Nunca `transition-all` (trinquete `npm run lint:motion`, línea base 0). Se anima solo
  pintura y transformación: `transition-paint`, `transition-colors`, `transition-transform`.
- Duraciones y curva del tema: `duration-fast` (120 ms), `duration-base` (200 ms),
  `duration-slow` (400 ms), `ease-forma`.
- Pulsación: `active:scale-press` (**0,98**; 1 con movimiento reducido). La llevan `Button`
  con fondo, `IconButton` y `Card pressable`.

## 7. Estados (RF-D6)

- Nunca «0», «0.00» ni «--» cuando falta el dato: `EmptyState` con una acción («Conectar
  Strava», «Registrar…»). Si falta la cifra del héroe, no se pinta la cifra.
- Toda pantalla tiene esqueleto de carga (`Skeleton` / `LoadingState`).

## 8. Primitivas

Recetas en `*Classes.js`; las pantallas solo pasan colocación y espaciado en `className`
(`npm run lint:ui`).

### `Hero`
Héroe sin caja, con filete superior (`hero-rule`) teñido por el chip o por `accent`.

| Prop | Qué |
|---|---|
| `eyebrow` | contexto corto (mayúsculas espaciadas) |
| `chip` | `{ label, tone }`, tono `neutral \| peak \| productive \| overload \| critical` |
| `label`, `value`, `unit` | la cifra protagonista (`value` ya formateado; sin valor no se pinta) |
| `delta` | normalmente `<Delta …/>` |
| `metric` | clave `data-metric` de la cifra |
| `line`, `sub` | frase narrativa y línea secundaria |
| `aside` | lo que acompaña a la cifra (no controles que cambian otra cosa) |
| `layout` | `split` (texto \| cifra, por defecto) o `stack` (cifra primero, frase debajo) |
| `accent`, `as`, `className`, `data-*` | color del filete, etiqueta, colocación |

Ejemplo: `dashboard/FormHero.jsx`.

### `Stat`
`label` (eyebrow, opcional), `value` (formateado), `unit`, `delta`, `sub` (una línea de
contexto), `size` `sm | md | lg`, `mono`, `metric`, `as`, `className`. Ejemplos:
`dashboard/KpiCard.jsx` (`lg`, sin etiqueta) y `calendar/MonthHero.jsx` (`md`).

### `Delta`
Una sola variación para toda la app: `value` (número; sin él no pinta nada), `text` (sustituye a
`+3,2` + `unit`), `unit`, `digits`, `flat` (banda neutra: |valor| < flat es estable),
`inverse` (subir es malo: fatiga, FC en reposo), `tone` (`good | bad | warn | flat`, cuando la
regla vive fuera), `label` (contexto para lectores de pantalla), `size` `sm | md`.

### `EmptyState`
`icon`, `title`, `description`, `tone` (`neutral | info | warning | danger`; `danger` es el
estado de error, con `role="alert"`), `action` (o `children`), `surface`, `className`.

### `InfoPopover`
El **único** popover de información. Anclado a su disparador, flota en un portal (no mueve la
página), no se sale de la pantalla ni tapa la cabecera o la barra inferior, y entra y sale
animado. Clic, toque, Enter o Espacio abren; Escape, Tab, tocar fuera o el disparador cierran;
solo hay uno abierto.

| Prop | Qué |
|---|---|
| `content` | texto o nodos del panel |
| `title` | encabezado opcional |
| `label` | nombre accesible del disparador («Más información sobre …»); con `children`, que incluya el valor |
| `children` | si lo hay, todo el hijo es el disparador (≥ 44 px, sin icono); si no, se pinta el botón «?», que además abre al pasar el ratón |

Úsalo para **explicar un dato**. No para: nombrar un botón de icono (`aria-label`, y `title` si
se quiere pista con ratón), valores que siguen al cursor en una gráfica (`ChartTooltip`) ni
texto recortado de una fila que ya se puede abrir. No lo pongas dentro de otro control pulsable
ni dentro de un `Modal` con `trapFocus`. Ejemplos: `fitness/StatsCard.jsx` (prop `info`),
`activity/detail/DetailHero.jsx` y el resumen semanal de `calendar/CalendarMonthView.jsx`.

### `Segmented tabs`
Con `tabs` e `idPrefix` (y `options`), el control es una lista de pestañas accesible:
`role="tablist"`, opciones `role="tab"` con `aria-selected`, `aria-controls` y tabindex itinerante;
flechas, Inicio y Fin cambian de pestaña. El panel usa `segmentedPanelId(idPrefix, value)` como `id`
y `aria-labelledby={segmentedTabId(idPrefix, value)}`. Usa `useId()` para el prefijo: el carrusel
móvil monta cada pantalla dos veces. Ejemplo: `pages/FitnessStatsPage.jsx` (Carga · Potencia ·
Carrera · Volumen).
