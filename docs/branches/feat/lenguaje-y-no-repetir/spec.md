# B6 · Lenguaje y no repetir

## 1. Identificación
- **ID:** `spec-b6-lenguaje`
- **Título:** Glosario único, nombres sin ambigüedad y cada dato en su sitio
- **Autor:** agente (sesión B6)
- **Fecha:** 2026-11-30
- **Estado:** en curso — aprobada el 2026-11-30 con D1–D8 en la opción A (§9)

## 2. Objetivo
Que cada concepto tenga un solo nombre y una sola explicación, definidos en un único fichero, y que las
pantallas dejen de repetir o contradecir cifras.

## 3. Contexto y justificación
- «Un dato, un sitio» (`docs/design/forma.md` §2, `e2e/metrics.spec.js`) solo se vigila **dentro** de una pantalla y solo para cifras con `data-metric`.
- Las explicaciones están repartidas por ~10 componentes; `utils/activityMetricDescriptions.js` solo sirve al detalle. En Inicio, Rendimiento y Salud no se explica CTL, ATL, TSB ni VFC.
- Ya son fuente única y se mantienen: `utils/formState.js`, `utils/load.js` (`acwrZone`), `utils/sport.js`, `utils/vo2Source.js`, `utils/zones.js`, `ui/InfoPopover`.
- Verificado con los mocks de `e2e/support/mockApp.js` (escritorio y móvil) y en el código. Líneas sobre `origin/develop` (`ca338e9`), rutas relativas a `src/`.

## 4. Inventario

### 4.1 Fallos (se arreglan sin necesidad de decidir)
| # | Qué pasa | Dónde |
|---|----------|-------|
| F1 | Visor de sesión planificada: busca `run/bike/…` pero se guarda `Run/Ride/…`. Título «Entrenamiento de Ride/Run», etiqueta «RIDE», icono y color genéricos (también con nombre). Visto en pantalla. | `components/calendar/WorkoutViewerModal.jsx:56-62,86`; `PlannerModal.jsx:60-64` |
| F2 | El mock guarda `title` y la app lee `name`: ningún E2E ve una sesión con nombre. | `e2e/support/mockApp.js:222-250`; `utils/calendarEngine.js:288` |
| F3 | Cadencia de carrera: la cifra del detalle se dobla (172 ppm) y la gráfica y las vueltas no (86). | `hooks/useActivityMetrics.js:135,210`; `activity/detail/chartSeries.js:44`; `ActivityCharts.jsx:26`; `LapsTab.jsx` |
| F4 | Zonas de potencia del detalle en inglés («Z1 Recovery», «Z7 Neuromusc»). | `hooks/useActivityMetrics.js:92` → `activity/detail/ZonesCard.jsx:28` |

### 4.2 Un nombre, varios conceptos
| Nombre | Significados hoy | Dónde |
|--------|------------------|-------|
| **Forma** | la app; pestaña móvil de `/stats` (en escritorio «Rendimiento»); TSB con y sin sigla; «Estado de forma» sobre una cifra que es Fitness; «forma física» en frases | `landing/Header.jsx:12`; `layout/BottomNav.jsx:17`; `dashboard/Navbar.jsx:70`; `AdvancedAnalytics.jsx:210`; `utils/statsNarrative.js:22`; `CalendarMonthView.jsx:64,143`; `EvolutionChart.jsx:33,129`; `FormHero.jsx:22-26`; `coachInsights.js:57`; `useWellnessAnalytics.js:155` |
| **Inicio / Dashboard** | la misma pantalla | `BottomNav.jsx:16`; `Navbar.jsx:69` |
| **Carga** | carga de sesión; suma 7 d; nombre de pestaña; «Ratio de carga» y chip «Carga baja»; «Sin Carga» para el **esfuerzo** del día; «Carga Extrema (TSB)» para la **forma**; Monotonía «índice de carga» | `statsNarrative.js:26`; `FitnessStatsPage.jsx:19`; `AdvancedAnalytics.jsx:155,216`; `utils/load.js:61-67`; `HealthPage.jsx:110`; `useWellnessAnalytics.js:153` |
| **Fatiga** | ATL; recuperación baja («Fatiga Alta»); «fatiga crónica» (error: ATL es la aguda); «Fatiga Parasimpática» | `health/readiness.js:49`; `HealthPage.jsx:101`; `useWellnessAnalytics.js:104,153` |
| **Recuperación** | puntuación 0–100; zona 1; etiqueta de esfuerzo; beneficio; plantilla de sesión | `HealthHero.jsx:33`; `zones.js:30,64`; `useWellnessAnalytics.js:160`; `fitnessStatsEngine.ts:790` |
| **Impacto** | «Esfuerzo del día · Impacto del día» (Salud) e «Impacto del entrenamiento» (detalle) | `health/ReadinessRings.jsx:31`; `activity/detail/AnalysisSidebar.jsx:32` |
| **Rampa** | cambio semanal de CTL; bloque progresivo del planificador | `AdvancedAnalytics.jsx:154`; `CalendarMonthView.jsx:149`; `PlannerModal.jsx:188` |
| **ppm** | FC (Perfil) y cadencia de carrera | `SportZonesSection.jsx:50`; `activityMetricsBySport.js:115` |

### 4.3 Un concepto, varios nombres
| Concepto | Variantes | Dónde |
|----------|-----------|-------|
| TSB > 25 | «Transición» / «Desentrenamiento» | `formState.js`; `useWellnessAnalytics.js:155` |
| Unidad de FC | bpm / lpm / ppm | `activityMetricsBySport.js:122`; `LapsTab.jsx:29`; `BiomarkersGrid.jsx:20`; `SportZonesSection.jsx:50`; `GeneralSection.jsx:81,86` |
| FC en reposo | «FC Reposo», «FC reposo», «FC Mínima», «RHR», «pulso en reposo» | `BiomarkersGrid.jsx:20`; `useWellnessAnalytics.js:136,139` |
| Zonas de FC | «SubUmbral/SupraUmbral/Z6 VO2Max» / «Subumbral/Superumbral/Capacidad aeróbica» | `zones.js:64`; `profile/SportZonesSection.jsx:9` |
| VO₂max | unidad «ml/kg» / «ml/kg/min» | `BiomarkersGrid.jsx:24`; `fitness/Vo2MaxCard.jsx:42` |
| FTP estimado | «FTP estimado» / «eFTP» | `EstimatedFtpCard.jsx:25-32` |
| Textos sueltos | «Coach Insights», «Kcal totales», «W Media», «FC Media», «Vel. Media», «Deep Sync», «telemetría» | `AnalysisSidebar.jsx:51`; `activityMetricDescriptions.js`; `MmpAndEfCard.jsx:144-162` |

### 4.4 Repeticiones
| # | Pantalla | Repetido | Dónde | Propuesta (el dato se queda en…) |
|---|----------|----------|-------|----------------------------------|
| R1 | Inicio | La frase del héroe repite «−11,0 % en 28 días» (junto a ella) | `utils/formSummary.js:20-22` | El `Delta`; la frase pierde la tendencia |
| R2 | Inicio | «La carga reciente es baja» repite el chip «Carga baja» del ratio | `formSummary.js:25-27` | La tarjeta del ratio |
| R3 | Inicio ↔ Rendimiento | Mismo chip, frase, consejo y TSB | `FormHero.jsx`; `statsNarrative.js:19-24` | D4 |
| R4 | Calendario | La frase del mes repite sesiones, tiempo, %, y planificadas («Te quedan N» / «N por venir») | `utils/monthSummary.js:56-66`; `calendar/MonthHero.jsx:50` | D6 |
| R5 | Calendario | «Sin plan» en cada semana | `CalendarMonthView.jsx:113,166` | Solo si el mes tiene algún plan |
| R6 | Detalle | «Mantenimiento» tres veces en la tarjeta de impacto | `AnalysisSidebar.jsx:4-51` | El chip |
| R7 | Detalle (bici) | «Pico W» en cifras y tarjeta «Picos de potencia» | `activityMetricsBySport.js` | La tarjeta |

VO₂max ciclismo en Inicio y en Potencia es entre pantallas y con origen rotulado: se mantiene.

### 4.5 Contradicciones
| # | Qué | Dónde |
|---|-----|-------|
| C1 | VFC: Rendimiento clasifica por % de la base (Equilibrado/Bajo/No equilibrado), dice «por debajo de tu línea base» y calcula un «Estrés» propio (`100 − ratio·100 + 40`); Salud usa un rango normal (Adaptado/Hiper-Recuperado/Suprimido), con los mismos datos dice «VFC Óptima… bajo estrés» y tiene su estrés. | `fitnessStatsEngine.ts:1093-1150`; `statsNarrative.js:29-45`; `useWellnessAnalytics.js:92-115` |
| C2 | VO₂max: 56,2 (bici), 64,7 (carrera), 52,0 (dispositivo, en Salud). Origen rotulado salvo la unidad. | `utils/vo2Source.js`; `BiomarkersGrid.jsx:24` |

Visto con mocks y **no confirmado** como fallo: en el detalle, FC, velocidad y ritmo medios de la cabecera
difieren del «Media» de las gráficas (137/131; 4:54/4:49). La cabecera sale de la actividad y la gráfica de
las muestras; puede ser del mock. Se comprueba en el PR 1 y solo se corrige si la causa es de la app.

### 4.6 Gráfica de Inicio: Forma en eje oculto
`components/dashboard/EvolutionChart.jsx`: TSB va en un `YAxis` derecho oculto con dominio
`dataMin − 30 … dataMax + 30`; CTL y ATL en el izquierdo. Con los mocks, TSB +14 se dibuja a la altura
del «33» visible, **por encima** de Fatiga 28, y la banda óptima (5–25) cae entre ~24 y ~40. El trazo no
solo no se lee: induce a error. Hay que cambiarlo (opciones en D3).

## 5. Glosario propuesto
Fichero único `src/utils/glossary.js`: `{ id, name, sigla?, unit?, description }`.

| id | Nombre | Sigla / unidad | Qué es (texto de ayuda) |
|----|--------|----------------|-------------------------|
| `load` | Carga | sin unidad | Resume una sesión según duración e intensidad: una hora al umbral son 100. Única explicación donde se menciona «TSS». Las sumas llevan periodo: «Carga 7 d». |
| `ctl` | Fitness | CTL | Media de tu carga de las últimas 6 semanas: tu base. |
| `atl` | Fatiga | ATL | Media de tu carga de los últimos 7 días: el cansancio reciente. |
| `tsb` | Forma | TSB | Fitness menos Fatiga: lo fresco que llegas (D1). |
| `acwr` | Ratio de carga | — | Carga de 7 días frente a la de 28. Chips: «Por debajo de tu base», «Zona óptima», «Vigilar», «Riesgo». |
| `ramp` | Rampa | puntos/semana | Cambio del Fitness en 7 días. En el planificador, el bloque pasa a «Progresivo». |
| `hrv` | VFC | ms | Variación entre latidos en reposo. |
| `rhr` | FC en reposo | lpm | Siempre este nombre (sin «RHR» ni «FC Mínima»). |
| `recovery` | Recuperación | 0–100 | Puntuación del día. Estados: «Óptima», «Adaptándose», «Baja» (no «Fatiga Alta»). |
| `effort` | Esfuerzo del día | 0–10 | Estados: «Sin esfuerzo», «Ligero»… (ni «Sin Carga» ni «Recuperación»). |
| `impact` | Beneficio de la sesión | — | Lo que entrena la sesión (detalle). |
| `vo2max` | VO₂max | ml/kg/min | Siempre con su origen (`vo2Source.js`). |
| `ftp` | FTP / FTP estimado | W | Sin «eFTP». |
| `np`, `if`, `vi`, `ef`, `decoupling`, `work` | como hoy; «Desacople» (no «Drift»), «Eficiencia» | | Se mudan desde `activityMetricDescriptions.js`. |

- Zonas, una sola lista en `utils/zones.js`. FC: Recuperación, Aeróbico, Tempo, Subumbral, Supraumbral, VO₂max, Anaeróbico. Potencia: Recuperación, Resistencia, Tempo, Umbral, VO₂max, Anaeróbico, Neuromuscular.
- Resto: «Coach Insights» → «Comentarios del entrenador»; «Calorías», «Potencia media», «FC media», «Velocidad media», «Ritmo medio»; «Completar datos» y «datos segundo a segundo» en vez de «Deep Sync» y «telemetría».
- Unidades: FC `lpm`, cadencia de carrera `ppm`, bici `rpm`.

## 6. Requisitos funcionales
- [ ] RF-1 Corregir F1–F4. El visor usa `sportOf`/`SPORT_LABELS`; sin nombre titula «Entrenamiento de Ciclismo/Carrera/Natación/Fuerza» o «Entrenamiento».
- [ ] RF-2 `glossary.js` es la única fuente de nombres, unidades y explicaciones de §5; `activityMetricDescriptions.js` lee de él o desaparece.
- [ ] RF-3 Aplicar §5 a §4.2 y §4.3 (según D1, D2 y D8).
- [ ] RF-4 Explicaciones de CTL, ATL, TSB, ratio y VFC con `ui/InfoPopover` (según D7).
- [ ] RF-5 Eliminar R1, R2, R5, R6, R7; R3 y R4 según D4 y D6.
- [ ] RF-6 Una sola lectura de la VFC (según D5).
- [ ] RF-7 La Forma de la gráfica de Inicio se lee contra una escala visible (según D3).
- [ ] RF-8 `docs/design/forma.md` recoge la regla del glosario y «entre pantallas».

Fuera de alcance: fórmulas de métricas (salvo F3 y D5), la landing, base de datos, dependencias.

## 7. Criterios de aceptación
- [ ] Ningún tipo de deporte en inglés en visor, calendario ni zonas.
- [ ] Un test de vitest falla si reaparece un nombre retirado («Coach Insights», «Z1 Recovery», «RHR», «Deep Sync», «eFTP», «Fatiga Alta»…) como texto de interfaz.
- [ ] `/stats` y `/` se llaman igual en móvil y escritorio; la barra inferior cabe a 390 px.
- [ ] La misma VFC no recibe dos valoraciones.
- [ ] `npm run verify` en verde; CI < 5 min **sin tests E2E nuevos**.
- [ ] Capturas antes/después a 390 y 1440 px, claro y oscuro, en los PR con cambio visual.

## 8. Diseño técnico y pruebas
- **Utilidades:** `glossary.js` (nuevo), `activityMetricDescriptions.js`, `zones.js`, `load.js`, `formState.js`, `formSummary.js`, `statsNarrative.js`, `monthSummary.js`.
- **Componentes:** dashboard, calendario, detalle, salud, rendimiento, navegación y perfil (ficheros por PR en `plan.md`).
- **Base de datos, rutas, store:** sin cambios.
- **Unitarias:** glosario y trinquete de nombres (mismo patrón que `cargaNaming.test.js`, cuya lista permitida pasa a ser `glossary.js`), visor por tipo, cadencia, resúmenes.
- **E2E:** solo actualizar textos esperados (`dashboard.spec.js`, `intervals-sync.spec.js`, `metrics.spec.js` buscan el enlace «Dashboard») y arreglar el mock. Ningún caso nuevo.

## 9. Decisiones del usuario

**D1 · ¿Qué se llama «Forma»?**
- **A (recomendada):** la marca y el TSB («Forma (TSB)»). Las pestañas pasan a «Inicio» y «Rendimiento» en móvil y escritorio.
- B: el TSB pasa a «Frescura»; «Forma» queda solo como marca.
- C: como A, pero la pestaña móvil sigue llamándose «Forma».

**D2 · Siglas CTL / ATL / TSB**
- **A (recomendada):** nombre en español con sigla donde la cifra se presenta («Fitness (CTL)»); solo el nombre en leyendas y huecos pequeños.
- B: igual, cambiando «Fitness» por «Condición».
- C: solo nombres; la sigla queda dentro de la explicación.

**D3 · Gráfica de Inicio (Forma)**
- **A (recomendada):** panel propio debajo, mismo eje de fechas, eje visible con línea 0 y banda óptima (reparto aprox. 70/30).
- B: una sola escala izquierda para las tres series, con línea 0 (cambio mínimo; Fitness y Fatiga se comprimen).
- C: dejar dos escalas y mostrar el eje derecho (menos legible).

**D4 · Héroe de Inicio y de Rendimiento**
- **A (recomendada):** Inicio conserva estado, frase y consejo; Rendimiento muestra Forma, su chip y las cifras, sin repetir frase ni consejo.
- B: Rendimiento pierde el héroe de Forma y empieza por las pestañas.
- C: dejarlo como está.

**D5 · VFC y «Estrés»**
- **A (recomendada):** la VFC vive en Salud; salen de Rendimiento la VFC y el «Estrés» calculado. Se pierde la VFC leída de actividades cuando no hay datos de dispositivo.
- B: sigue en Rendimiento solo como valor y base, con la misma clasificación que Salud; sin «Estrés».
- C: solo unificar la clasificación y las palabras.

**D6 · Frase del mes en Calendario**
- **A (recomendada):** la frase solo dice la comparación («Un 12 % más tiempo que en los mismos días del mes anterior»); sesiones, tiempo, plan y cumplimiento quedan en las cifras.
- B: se mantiene la frase y se quitan las cifras que repite.
- C: dejarlo como está.

**D7 · Dónde se explican las métricas**
- **A (recomendada):** botón de información junto a la cifra principal de cada una (Inicio, Rendimiento, Salud, Calendario y detalle).
- B: además, una pantalla «Glosario» en Perfil.
- C: solo el glosario en Perfil.

**D8 · Unidad de frecuencia cardiaca**
- **A (recomendada):** `lpm` (cadencia de carrera `ppm`).
- B: `bpm`.
- C: `ppm` para FC y «pasos/min» para la cadencia.

## 10. Notas
- La pestaña «Carga» de Rendimiento y «Ratio de carga» se conservan: hablan de la Carga.
- Los nombres de zonas guardados por el usuario no se tocan; solo cambian etiquetas fijas.
