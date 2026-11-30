# B7 · Modo por deporte

## 1. Identificación
- **ID:** `spec-b7-modo-por-deporte`
- **Título:** La app se adapta a los deportes y datos de cada persona
- **Autor:** agente (sesión `modo-por-deporte`)
- **Fecha:** 2026-11-30
- **Estado:** aprobada (2026-11-30), con la opción A en D1–D5
- **Base auditada:** `develop` @ `3a086db` (lectura de código, sin ejecutar la app)

## 2. Objetivo
Quien hace running y bici no ve jerga (TSS) ni secciones o métricas que no le sirven. La app lo
decide sola a partir de sus actividades; no hay ajuste de «deporte principal».

## 3. Decisiones ya aprobadas (no se reabren)
1. **Automático** (enfoque B). Potencia solo con potenciómetro; Carrera solo si se corre. En los
   resúmenes mandan tiempo y distancia por deporte y la carga queda en segundo plano. Un selector
   manual futuro debe seguir siendo posible.
2. La cifra se llama **«Carga»**, sin unidad, en toda la app («Carga 85»). «TSS» solo en la
   explicación del popover. El cálculo no cambia.
3. Detalle de bici con potenciómetro: a la vista potencia media, NP y carga; IF, VI, EF y trabajo
   (kJ) en «Más métricas».
4. «Practicas un deporte» / «tienes potenciómetro» = al menos una actividad (con datos de potencia)
   en los últimos 90 días. La sección desaparece sola y vuelve.

## 4. Auditoría

### 4.1 Clasificadores de deporte
Hay dos reglas independientes: `getSportCategory` (`tssEngine.ts`; la usan `sportOf`, Historial,
Calendario, PMC, zonas, iconos) y `detectSportType` (`activityMetricsBySport.js`; detalle). Divergen:

| Tipo | `getSportCategory` | `detectSportType` |
|---|---|---|
| `Workout` | fuerza | genérico |
| `Weight Training` (con espacio) | fuerza | genérico |
| `Montaña…`, `Hiking` | otros (`hiking` no contiene `hike`) | senderismo |
| `Swim`, `Yoga` | natación, yoga | genérico (a propósito) |

### 4.2 Datos disponibles para detectar
- La fase 1 de `useActivitiesQuery` trae `type`, `date` y `watts_avg`. Los streams llegan después
  (95 días, la mayor parte de los 8,5 MB de arranque).
- `watts_avg` viene de `average_watts` de Strava, que **incluye potencia estimada** en salidas sin
  potenciómetro. Strava distingue con `device_watts`, que la app no guarda. No sirve por sí solo.
- La API de streams de Strava solo devuelve `watts` cuando se midieron. **Confirmado** (consulta de
  solo lectura, 2026-11-30): de las salidas con `watts_avg > 0`, 52 tienen serie `watts`, 48 tienen
  streams sin ella y 1 no tiene streams; antes de 2026-03 ninguna la trae y desde 2026-04 todas.
- **Rodillo:** `VirtualRide` cuenta como bici. Un rodillo inteligente o un potenciómetro virtual
  que grabe vatios en el archivo es **indistinguible** de un potenciómetro y cuenta como tal.

### 4.3 Rendimiento
`FitnessStatsPage.jsx` pinta siempre Carga · Potencia · Carrera · Volumen. Dos cosas se perderían
al ocultar pestañas:
- `MmpAndEfCard` (récords, curvas y EF de **bici y carrera**) vive en Potencia.
- `Vo2MaxCard` (carrera **y bici**) vive en Carrera.

`ThresholdsCard` muestra FTP y W/kg aunque no haya potenciómetro. La página se monta aunque se esté
en otra ruta (`MobileSwipePager`, y el árbol oculto por CSS).

`AdvancedAnalytics.jsx` **sí se usa**: es el Dashboard (`/`).

### 4.4 Inventario de «TSS» visible

| Pantalla | Archivo | Texto actual |
|---|---|---|
| Historial, resumen | `history/ActivitiesSummary.jsx` | «TSS», «TSS semanal», «TSS por semana» |
| Historial, semana | `history/WeekHeader.jsx` | «· 120 TSS» |
| Historial, filas | `HistoryList.jsx` (móvil y escritorio) | «45 TSS» |
| Dashboard, pie de gráfica | `AdvancedAnalytics.jsx` | unidad «TSS» |
| Calendario, mes | `calendar/MonthHero.jsx`, `utils/monthSummary.js` | «Carga (TSS)», «… y X TSS este mes» |
| Calendario, semana y fichas | `CalendarMonthView.jsx` | «TSS», «TSS planificados» |
| Calendario, mapa de carga | `charts/ActivityHeatmap.jsx` | título, tooltip, «Sin TSS», leyenda, aria, popover |
| Calendario, modales | `PlannerModal.jsx`, `WorkoutViewerModal.jsx` | «TSS» |
| Rendimiento, resumen | `utils/statsNarrative.js` | «TSS sumado en los últimos 7 días» |
| Rendimiento, volumen | `WeeklyVolumeAndFocusCard.jsx` | serie «TSS», info |
| Rendimiento, balance | `TrainingBalanceCard.jsx` | unidad, filas, info, «sin clasificar… o TSS» |
| Detalle, cifras | `utils/activityMetricsBySport.js` | unidad «TSS» |
| Detalle, popover | `utils/activityMetricDescriptions.js` | «Carga (TSS)» |
| Detalle, Coach | `hooks/useActivityMetrics.js` | «+100 TSS» |
| Landing | `landing/{Sections,Features,FeaturePreviews}.jsx` | «NP · IF · TSS» y otros |

Sin «TSS» visible: Perfil, Salud, `FormHero`, `EvolutionChart`. Nombres de código, comentarios y
`docs/architecture/metricas.md` no cambian.

## 5. Requisitos funcionales

### RF-1 · Un solo clasificador
- [ ] `detectSportType` se deriva de `sportOf` (bici, carrera, fuerza; caminata → senderismo; resto
      → genérico) con dos excepciones explícitas solo para el diseño del detalle: `Workout` sigue
      genérico; «montaña» y «hiking» siguen siendo senderismo.
- [ ] `getSportCategory` **no cambia** (afecta a CTL/ATL). Único cambio observable: `Weight Training`
      pasa a verse como fuerza en el detalle.

### RF-2 · Detección (`utils/sportPresence.js` + `hooks/useSportPresence.js`)
Ventana: 90 días contando hoy (`activityDayKey(date) >= addDays(todayKey(), -89)`).

- [ ] **Corre** = alguna actividad de la ventana con `sportOf = run` (incluye cinta, trail y
      `VirtualRun`; no caminata ni senderismo). No exige distancia ni pulso.
- [ ] **Monta en bici** = alguna con `sportOf = bike` (incluye `VirtualRide`, e-bike, MTB).
- [ ] **Tiene potenciómetro** = alguna salida en bici de la ventana con potencia medida (D2, D3):
      1. candidatas: bici en la ventana con `watts_avg > 0`; sin candidatas → **no**, sin pedir nada;
      2. alguna candidata con `streams_data.watts` en caché → **sí**;
      3. si no, una consulta que devuelve como mucho un `id`: candidata con serie `watts`, o aún sin
         streams (duda a favor) → **sí**; si todas tienen streams y ninguna trae `watts` → **no**.
- [ ] El resultado es `{ run, bike, powerMeter: 'yes' | 'no' | 'pending' }`. Todo el resto de la app
      lee de ahí; un selector manual futuro se añadiría sobre ese objeto.
- [ ] Se recalcula al sincronizar, borrar o añadir actividades. No se guarda en el perfil.

| Caso | Resultado |
|---|---|
| Actividades aún cargando | La pantalla de carga actual; no se decide nada |
| Consulta de potencia pendiente o con error | Se trata como **sí** (la pestaña solo desaparece con un «no» confirmado) |
| Sin ninguna actividad / usuario nuevo | El estado vacío global actual («Aún no hay actividades») |
| Todo el historial es anterior a 90 días | Solo Carga y Volumen; vuelven al retomar |
| Solo natación, fuerza, caminata u otros | Solo Carga y Volumen |
| Solo carrera | Carga · Carrera · Volumen (también con potencia de carrera) |
| Bici sin potenciómetro (vatios estimados) | Sin Potencia (ver D1) |
| Potenciómetro sin telemetría descargada | Potencia visible, con «Completar telemetría» |
| Fecha ilegible o tipo vacío | No cuenta |

### RF-3 · Rendimiento
- [ ] Pestañas: **Carga** y **Volumen** siempre; **Potencia** si `powerMeter ≠ no`; **Carrera** si
      `run`. Mismo orden que hoy.
- [ ] Reparto de tarjetas según D1 (propuesta A), sin selectores de deporte: récords y VO₂max de
      carrera en Carrera; récords y VO₂max de bici en Potencia o, si se monta sin potenciómetro, al
      final de Carga (el VO₂max sale entonces de la estimación por pulso en reposo y máximo). La
      curva «Potencia» no se ofrece si no hay datos.
- [ ] Umbrales: FTP y W/kg solo con potenciómetro; ritmo umbral solo si corre; peso siempre.
- [ ] `/stats?tab=potencia` (o `carrera`) oculta: se muestra Carga y la URL se limpia con `replace`,
      sin aviso. Solo con `pathname === '/stats'` y detección resuelta. Igual si la pestaña
      desaparece estando en ella. Una pestaña desconocida sigue cayendo en Carga.

### RF-4 · «Carga»
- [ ] Todo el inventario de §4.4 dice «Carga», sin unidad: «Carga 85», «Carga 120/300», «Carga
      planificada 300», «Sin carga».
- [ ] «TSS» aparece **solo** en dos popovers: el de la cifra en el detalle y el del mapa de carga
      («La carga (TSS) resume…»). Los demás popovers dicen «carga».
- [ ] Los cálculos, nombres de campos y redondeos no cambian.
- [ ] «Carga diaria» de Salud (esfuerzo 0–10) según D4.

### RF-5 · Resúmenes: tiempo y distancia por deporte
Se calculan con las actividades **del periodo mostrado** (no dependen de la ventana de 90 días).
Función única `summarizeBySport` en `activityGroups.js`: deporte, sesiones, minutos, metros; de más a
menos tiempo; máximo 3 filas y «Otros». La distancia solo si es mayor que 0. Con un solo deporte no
se repite el desglose.

```
Tiempo 14 h 20 · 21 sesiones
Ciclismo 9 h 10 · 246 km   Carrera 4 h 30 · 48 km   Fuerza 40 min
Carga 812
```

- [ ] Historial, cabecera: tiempo y desglose primero; carga pequeña; la línea de tendencia pasa a
      **horas por semana**.
- [ ] Historial, semana: «3 act · 4 h 10 · 72 km» y la carga al final, atenuada (en móvil se oculta
      la distancia si no cabe). La distancia total solo si la semana es de un deporte; si hay varios,
      distancia por deporte en pantallas anchas y solo tiempo en móvil. Filas: sin cambios de orden;
      «Carga 45».
- [ ] Dashboard, pie del periodo: sesiones, tiempo y distancia por deporte (hoy suma km de deportes
      distintos); carga al final.
- [ ] Calendario, mes: Tiempo, Sesiones, Cumplimiento y Carga, en ese orden. La frase y su
      comparación pasan a tiempo («Llevas 12 sesiones y 14 h este mes, un 8 % más…»).
- [ ] Calendario, semana: tiempo grande, distancia por deporte debajo, carga y progreso del plan en
      pequeño.
- [ ] Rendimiento, volumen: barras = horas, línea = Carga (eje propio).
- [ ] El mapa de carga, el héroe de forma, «Carga 7 d» y el balance siguen midiendo carga.
- [ ] Historial, chips de deporte: solo los presentes en el historial (Todo siempre).

### RF-6 · Detalle de actividad
- [ ] Bici con serie de potencia en **esa actividad**: a la vista potencia media, NP y Carga, junto
      al resto de cifras actuales; IF, VI, EF y trabajo en un desplegable «Más métricas», cerrado,
      accesible con teclado y ≥ 44 px.
- [ ] Bici sin potencia: no hay cifras de potencia (como hoy); EF por velocidad, en «Más métricas».
- [ ] Sin cifras plegadas no se pinta el desplegable. Otros deportes: sin cambios (salvo D5).

## 6. Fuera de alcance
Glosario y repeticiones entre pantallas (B6); ajuste manual de deporte; zonas del Perfil; modo
«Vatios» del planificador; selector de VO₂max del Dashboard (ya es automático); cambios de cálculo;
recortes de datos de B8a; el bug de modales del Calendario en móvil.

## 7. Criterios de aceptación
- [ ] La tabla de RF-2 está cubierta por pruebas.
- [ ] Un usuario solo corredor no ve la pestaña Potencia, FTP ni W/kg; uno sin carrera no ve Carrera.
- [ ] Un usuario con bici y vatios estimados (streams sin `watts`) no ve Potencia.
- [ ] Ninguna información que hoy existe se pierde para quien tiene los datos.
- [ ] `/stats?tab=potencia` sin potenciómetro termina en `/stats` con Carga.
- [ ] La detección no descarga `streams_data`: como mucho una consulta que devuelve un `id`.
- [ ] Ninguna pantalla muestra «TSS» con los popovers cerrados (prueba automática).
- [ ] CTL, ATL, TSB y carga dan los mismos números que antes.
- [ ] Sin desbordamientos a 390 y 1440 px, claro y oscuro; capturas antes y después en cada PR.
- [ ] CI en verde y por debajo de 5 minutos.

## 8. Diseño técnico
- **Utilidades:** `sportPresence.js` (nueva), `sport.js`, `activityMetricsBySport.js`,
  `activityGroups.js`, `monthSummary.js`, `calendarEngine.js` (desglose semanal), `statsNarrative.js`.
- **Hooks:** `useSportPresence.js` (nuevo, TanStack Query; clave con los `id` candidatos),
  `useFitnessAnalytics.js` (deporte de curva y VO₂max controlados por la pestaña).
- **Componentes:** los de §4.4, `FitnessStatsPage`, `MmpAndEfCard`, `Vo2MaxCard`, `ThresholdsCard`,
  `DetailHero`, `SportChips`.
- **Base de datos:** sin migraciones (con D3 = A). **Rutas y store:** sin cambios.
- Design system v2 y tokens «Neón profundo»; sin hex.

## 9. Pruebas
- **Unitarias:** `sportPresence` (ventana, bordes 89/90 días, cada caso), clasificador, resúmenes por
  deporte, métricas visibles y plegadas, guarda de textos «TSS».
- **Integración:** `useSportPresence` (sin candidatas no consulta; error → visible), pestañas,
  redirección, resúmenes y detalle.
- **E2E:** `mockApp.js` con perfiles «solo carrera» y «bici sin potenciómetro»; `stats.spec.js`
  (pestañas y enlace oculto); barrido sin «TSS»; layout/mobile a 390 y 1440 px.

## 10. Decisiones (resueltas el 2026-11-30: opción A en las cinco)

**D1 · ¿Dónde van los récords y el VO₂max cuando falta una pestaña?**
- **A (recomendada):** separar por deporte (bici en Potencia, carrera en Carrera). Quien va en bici
  sin potenciómetro ve sus récords de pulso y velocidad, su EF y su VO₂max al final de Carga.
- B: pestaña nueva «Récords», siempre visible, con selector de deporte.
- C: dejarlos donde están; quien no tenga la pestaña no los ve.

**D2 · ¿La potencia de carrera (reloj o sensor) activa la pestaña Potencia?**
- **A (recomendada):** no; la pestaña es de bici. Esas curvas se ven en Carrera.
- B: sí.

**D3 · ¿Cómo saber que la potencia es medida?**
- **A (recomendada):** la consulta ligera de RF-2. Sin migración. Depende del supuesto de §4.2, que
  se comprueba antes de programar (plan, paso 0).
- B: guardar `device_watts` (migración, cambio en la sincronización y rellenar lo antiguo). Exacto.
- C: usar solo `watts_avg`. Instantáneo, pero muestra Potencia a quien tiene vatios estimados.

**D4 · Salud tiene un anillo «Carga diaria» (0–10) que no es esta carga.**
- **A (recomendada):** renombrarlo ya a «Esfuerzo del día».
- B: dejarlo para B6.

**D5 · Métricas de potencia o expertas que la decisión 3 no menciona** (Drift en el detalle; IF en el
visor de entrenos planificados, hoy visible también al correr).
- **A (recomendada):** Drift a «Más métricas» en bici; IF del visor solo en bici con potenciómetro.
- B: dejarlas como están.
