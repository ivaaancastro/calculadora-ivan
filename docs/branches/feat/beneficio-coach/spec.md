# Beneficio de la sesión y resumen del coach

## 1. Identificación
- **ID:** `spec-beneficio-coach`
- **Título:** Beneficio principal de la sesión (estilo Garmin) y resumen del coach, recalculados con tiempo en zonas y carga
- **Autor:** agente (sesión `beneficio-coach`)
- **Fecha:** 2026-12-10
- **Estado:** implementada (PR #236 cálculo, #238 coach, #239 interfaz). Decisiones D1–D7 aprobadas (opción A) el 2026-12-10; D8 = A confirmada. Pendiente menor: caída de ritmo en la segunda mitad (§8.1, frase 3).

## 2. Objetivo
Que el beneficio de cada sesión («Base aeróbica», «Umbral», «VO₂ máx»…) salga de reglas comprobables sobre el tiempo en zonas y la carga relativa a la forma del usuario, y que el resumen del coach sea corto, útil, coherente con ese beneficio y con una recomendación para mañana. Todo con reglas deterministas: sin IA generativa ni llamadas externas.

## 3. Contexto y justificación
- El usuario dice que el beneficio «no funciona bien ni calcula bien» y que el resumen del coach debe mejorar.
- Afecta a `calculateTrainingEffect` (`src/utils/fitnessStatsEngine.ts:685`), `buildCoachInsights` (`src/utils/coachInsights.js`), `useActivityMetrics` (`trainingEffect` y `fitnessAnalysis`, líneas 341–393) y `AnalysisSidebar.jsx`.
- **No hay ninguna prueba de `calculateTrainingEffect`** (ni unitaria ni E2E): el cálculo nunca se ha contrastado con sesiones reales ni sintéticas.
- Línea base: `origin/develop` `ca8b415`. Rutas relativas a la raíz del repositorio.
- Relación con otras ramas: B1 (una sola fuente de TSS, `docs/architecture/metricas.md`), B6 (el beneficio solo se nombra en la tarjeta de impacto; el coach no lo repite) y B7 (qué deportes tienen potencia).

## 4. Diagnóstico con evidencia

### 4.1 Método
- Sin tocar el código, se portó a SQL el algoritmo **tal cual está hoy** (bucle EPOC con τ = 15 min, ráfagas anaeróbicas, cortes de `aS`/`anS` y árbol de etiquetas) y se ejecutó en modo **solo lectura** contra el proyecto FORMA sobre una **muestra aleatoria** de actividades con streams del único usuario con datos: 30 carreras, 12 bicis (6 con potencia y 6 sin), 6 de cada uno de Fuerza, Caminata, Workout y Hike (5 Hike).
- Se usaron los umbrales del perfil real (no se reproducen aquí) y, para el IF de la etiqueta, `FC media / LTHR` (el campo `intensity_factor` está vacío en la base). Peso 75 kg por defecto.
- Solo se leyeron **agregados por tipo y por etiqueta** (medias, mínimos, máximos). No se imprimió ninguna actividad ni dato personal.
- **Límites:** muestras pequeñas (a mayor muestra el servidor agota el tiempo de la consulta); el resultado es indicativo y la implementación (PR 1) debe repetirlo con más datos y en TypeScript.
- Datos que cuentan: `duration` está en **minutos** en la base (mediana de carreras 34; último instante del stream ≈ 38 min), no en segundos.

### 4.2 Qué devuelve hoy frente a lo que debería salir
Medias de cada grupo. `Z1`: % del tiempo bajo 81 % del LTHR; `Z4+`: % con FC ≥ 94 % del LTHR; `Aer`/`Ana`: efecto 0–5; «ráf.»: ráfagas anaeróbicas contadas.

| Tipo de sesión (muestra) | n | Dur. | FC/LTHR | Z1 | Z4+ | Aer / Ana | Beneficio hoy | Debería salir |
|---|---|---|---|---|---|---|---|---|
| Carrera moderada (rodaje/tempo suave) | 18 de 30 | 50 min | 0,84 | 30 % | 8 % | 2,5 / 0,6 | **Mantenimiento** | Base aeróbica (50 min casi todo en Z2–Z3) |
| Carrera muy corta/suave | 6 | 11 min | 0,75 | 81 % | 0 % | 0,9 / 0,2 | Recuperación | «Sin datos suficientes» (< 10 min) o Recuperación |
| Carrera de calidad (2 Tempo, 1 Umbral) | 3 | 25–71 min | 0,90–0,99 | 3–24 % | 32–86 % | 3,1–3,4 / 0,8–1,4 | Tempo ×2 / Umbral ×1 | Tempo / Umbral (correcto, por poco) |
| Carrera de 35 min a ritmo de umbral (IF ≈ 1,00) | 1 | 35 min | 1,00 | 1 % | 91 % | 3,6 / 1,4 | **VO₂max** | Umbral (solo 14 % ≥ 103 % LTHR) |
| Carrera con cambios de ritmo (37 min) | 1 | 37 min | 0,86 | 14 % | 13 % | 2,6 / 2,8 | **Sprint / Velocidad** | Tempo o Base (solo con ritmo/potencia se sabría si hubo series) |
| **Fondo largo (136 min)** | 1 | 136 min | 0,89 | 16 % | 27 % | 3,2 / 3,1 | **Capacidad anaeróbica** | **Base aeróbica** con carga alta |
| **Bici sin potenciómetro** | 6 de 6 | 93 min | 0,76 | 61 % | 2 % | 2,1 / **5,0** | **Sobre-esfuerzo** (6 de 6) | **Base aeróbica** |
| **Bici con potenciómetro, IF ≈ 0,77** | 4 de 6 | 129 min | 0,77 | 60 % | 2 % | 2,2 / 4,1 | **Capacidad anaeróbica** | Base o Tempo (27 % del tiempo ≥ 91 % del FTP) |
| Bici con potenciómetro, corta | 2 de 6 | 48–92 min | 0,70–0,78 | 64–92 % | 0–5 % | 1,6–2,1 / 0–2,3 | Mantenimiento / Sprint | Mantenimiento / Base |
| Caminata | 6 | 48 min | 0,44 | 100 % | 0 % | 0,4 / 0 | Recuperación | Recuperación (correcto) |
| Fuerza | 6 | 32 min | 0,52 | 98 % | 0 % | 0,7 / 0 | Recuperación | Fuerza (no es cardio: ver D4) |
| **Senderismo largo (189 min)** | 5 | 189 min | 0,52 | 100 % | 0 % | 1,0 / 0 | **Recuperación** | Base / Mantenimiento por duración |
| Workout (mezcla) | 4 de 6 | 112 min | 0,87 | 23 % | 30 % | 3,2 / 3,9 | Capacidad anaeróbica | Sin comprobar: no se sabe qué hizo (ver D4) |

Las filas en negrita son errores claros; el resto son aciertos o casos dudosos.

### 4.3 Fallos concretos (causa en el código)
| # | Fallo | Dónde | Efecto |
|---|-------|-------|--------|
| F1 | **Bici sin potencia**: una ráfaga es `velocidad > 5,5 m/s` (19,8 km/h). Cualquier salida a más de 20 km/h cuenta una ráfaga cada 30 s. | `fitnessStatsEngine.ts:759-760` | Anaeróbico 5,0 y «Sobre-esfuerzo» en las 6 bicis sin potencia (99 ráfagas de media, 56 % del tiempo por encima del corte). |
| F2 | **La FC no detecta esfuerzos anaeróbicos**: `dHR > 5` en 10 muestras con `FC > 82 % máx.` o `FC > 94 % máx.` dispara una ráfaga. Un calentamiento, una cuesta o la deriva cardiaca la cumplen. | `:755-756` | Fondo largo y bici suave con «Capacidad anaeróbica». |
| F3 | **Umbral de ráfaga con potencia**: `vatios > 1,35 × potencia umbral`. En bici es razonable, pero en carrera la «potencia umbral» sale de `(1000/ritmo)·peso·1,05`, una fórmula sin relación con los vatios de un medidor de potencia de carrera (225 de 245 carreras traen vatios). | `:704`, `:759` | Cortes arbitrarios en carrera. |
| F4 | **El EPOC se satura**: con τ = 15 min el valor llega al 95 % de su máximo en ~45 min y después solo depende de la intensidad (`0,42·e^(4,5·I)·15`). Dos horas en zona 2 puntúan igual que 45 minutos. | `:716-727` | Senderismo de 189 min a 100 % Z1 → 1,0 («Recuperación»); fondos largos infravalorados. |
| F5 | **Cortes absolutos (40/100/200/350) sin relación con la forma del usuario**: el mismo EPOC puntúa igual a un principiante y a un atleta con CTL alto, a diferencia de Garmin, que lo escala con el nivel de forma. | `:729-733` | La etiqueta no refleja cuánto estímulo supone para esa persona. |
| F6 | **Las etiquetas por IF medio, no por tiempo en zonas**: «Umbral» exige IF medio de la sesión > 0,92 (incluye calentamiento y vuelta a la calma); series a umbral con calentamiento caen en «Tempo». | `:812-824` | Una sesión de 3×10 min a umbral sale «Tempo». |
| F7 | **Etiquetas solo alcanzables con `aS ≥ 3,0`**: con 2,0–2,9 siempre «Mantenimiento», sea una hora fácil o un tempo. Tempo/Umbral/Base no pueden salir por debajo. | `:811-830` | El 60 % de las carreras de la muestra son «Mantenimiento»; la etiqueta pierde información. |
| F8 | **Sin streams, la duración está en unidades equivocadas**: `act.duration / 60` trata minutos como segundos (la base y `calculateActivityTSS` usan minutos). | `:736` | 60 min a 150 lpm → 0,04 de efecto aeróbico: siempre «Recuperación», anaeróbico 0. |
| F9 | **Etiquetas sin explicación**: «Sprint / Velocidad» y «VO₂max muy alto» no tienen frase en el coach ni en el glosario; «Sobre-esfuerzo» sale con un solo medidor ≥ 5. | `coachInsights.js`, `glossary.js` | Chip sin contexto. |
| F10 | **«EPOC 154 ml»** se muestra con unidad errónea y es jerga (B6). | `AnalysisSidebar.jsx:38` | Cifra que el usuario no puede interpretar. |
| F11 | No hay pruebas de `calculateTrainingEffect` y la función está sin uso en `AdvancedAnalytics.jsx:15` (importación muerta). | — | Cualquier cambio es a ciegas. |

### 4.4 Fallos del resumen del coach (qué dice hoy)
Hoy el coach son 1–3 frases sueltas que salen de `buildCoachInsights` y se filtran en `AnalysisSidebar`.

| # | Fallo | Evidencia |
|---|-------|-----------|
| C1 | **Desajuste de nombres (el «coachInsights benefit mismatch»)**: el coach busca `'Umbral'` y `'VO2 Max'`, el motor devuelve `'Umbral de Lactato'`, `'VO₂max'` y `'VO₂max muy alto'`. Esas frases **no se generan nunca**. Tampoco hay frase para `Tempo`, `Recuperación`, `Sprint / Velocidad` ni `Sobre-esfuerzo`. La prueba unitaria pasa porque escribe la cadena `'Umbral'` a mano. | `coachInsights.js:48-58` frente a `fitnessStatsEngine.ts:779-830`; `coachInsights.test.jsx:26` |
| C2 | **El filtro anti-repetición borra la frase de «Mantenimiento»** (`repeatsImpact`: la frase contiene la palabra) y la tarjeta no se pinta si no queda ninguna. Con el 60 % de las carreras en «Mantenimiento» y sin IF en carrera, muchas actividades no muestran **ningún** comentario. | `AnalysisSidebar.jsx:6,27,52` |
| C3 | **Repite cifras de otras tarjetas** (contra B6): IF, desacople en %, pico de 5 min en vatios. | `coachInsights.js:20-45,61` |
| C4 | **Contradicciones**: bici con potencia, IF 0,77 → «Buen control… niveles de base o recuperación» junto al chip «Capacidad anaeróbica». Bici sin potencia → «Sobre-esfuerzo» sin ninguna frase de intensidad. | §4.2 + `coachInsights.js:28` |
| C5 | **Frases genéricas o no demostrables**: «Eficiencia impecable» con cualquier |deriva| ≤ 5 % en sesiones de 10 minutos; el desacople > 10 % lo atribuye a «deshidratación o calor» sin ningún dato; derivas < −5 % no dicen nada. | `coachInsights.js:34-46` |
| C6 | **No hay recomendación para mañana a la vista**: `useActivityMetrics.js:373-380` calcula `nextStep`, `title`, `score` y `conclusion`, pero la interfaz solo usa `insights`. Código muerto. Además usa cortes absolutos de TSS (50/100) sin mirar la forma. | `useActivityMetrics.js:361-393`; `ActivityDetailPage.jsx:140` |
| C7 | **Sin contexto**: no usa Fitness/Fatiga/Forma, carga de la semana, días desde la última sesión dura ni lo habitual del usuario en ese deporte. | `buildCoachInsights` solo recibe IF, desacople, beneficio, curva de potencia y NP |
| C8 | **Extensión y forma**: hasta 3 frases de 150–250 caracteres numeradas «01 02 03»; el usuario lee un bloque largo sin conclusión. | `AnalysisSidebar.jsx:55-61` |

## 5. Investigación pública (qué se puede replicar)
Fuentes consultadas, sin copiar texto con derechos:
- [Garmin, «About Training Effect»](https://www8.garmin.com/manuals-apac/webhelp/forerunner745/EN-SG/GUID-40373029-CACF-4A21-A6E7-71A9D75EBBBA-398.html): el efecto aeróbico y el anaeróbico se muestran de 0,0 a 5,0 con bandas (sin beneficio, leve, mantiene, mejora, mejora mucho, esfuerzo excesivo a 5,0). El aeróbico se basa en la FC, la duración y la intensidad y se escala con el perfil y el historial; el anaeróbico, en FC y velocidad o potencia. Garmin indica que las intensidades constantes y los intervalos largos (> 180 s) empujan lo aeróbico y los intervalos repetidos de 10–120 s, lo anaeróbico.
- [Firstbeat, «EPOC and Training Effect»](https://www.firstbeat.com/en/science-and-physiology/epoc-and-training-effect/) y [su documento técnico](https://www.firstbeat.com/wp-content/uploads/2015/10/FFW609US05-171.pdf): el efecto aeróbico se define por el **EPOC máximo alcanzado**, modelado a partir de la FC y escalado según la forma de la persona; el anaeróbico, detectando intervalos de alta intensidad y analizando sus características.
- [TrainingPeaks, IF y TSS](https://www.trainingpeaks.com/learn/articles/normalized-power-intensity-factor-training-stress/): IF < 0,75 recuperación, 0,75–0,85 resistencia, 0,95–1,05 intervalos a umbral, 1,05–1,15 pruebas cortas; el TSS combina duración e intensidad.
- Intervals.icu y la [distribución por zonas (índice de polarización)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6582670/): trabajan con **tiempo en zonas**, no con un valor medio. No encontré documentación pública del cálculo propio de Intervals.icu; no se asume nada de él.

**Qué se puede replicar con los datos de Forma**
| Elemento | ¿Se puede? | Cómo |
|---|---|---|
| Efecto aeróbico 0–5 con peso de la duración y la forma | Sí, **aproximado** | Dosis = TSS de la sesión (ya es la fuente única, B1) escalada por el Fitness (CTL) del usuario. No es el EPOC propietario de Firstbeat: se dice «estimado». |
| Efecto anaeróbico 0–5 | Solo con **potencia o ritmo** | Esfuerzos de 10 s a 3 min por encima de ~120 % del FTP o ~110 % de la velocidad umbral. Con solo FC no se afirma (la FC va retrasada): se muestra «—». |
| Etiquetas de beneficio | Sí | Reglas sobre minutos en zonas (§7.3), no sobre el IF medio. |
| Escalado Garmin por historial (VO₂ máx, 28 días) | No | Forma no tiene el modelo de Firstbeat; se usa el CTL propio. |
| «Foco de carga» de 4 semanas de Garmin | No (otra spec) | Ya existe distribución de carga en Rendimiento. |
| Esfuerzo excesivo (5,0) | Como **aviso aparte** | Carga muy alta frente a lo habitual, no como beneficio. |

## 6. Decisiones que necesito del usuario
**Resuelto 2026-12-10:** D1–D7 = A. D8 = A asumida (sin respuesta explícita).

Marcadas con la opción recomendada primero.

| # | Decisión | Opciones |
|---|----------|----------|
| D1 | **Escala 0–5 estilo Garmin** en los medidores | **A.** Sí, 0–5 con una cifra visible y bandas con nombre (Leve, Mantiene, Mejora, Mejora mucho). B. Quitar las cifras y dejar solo la etiqueta. |
| D2 | **Nombres de las etiquetas** | **A.** Recuperación · Mantenimiento · Base aeróbica · Tempo · Umbral · VO₂ máx · Capacidad anaeróbica (7 etiquetas, con explicación en `GlossaryInfo`). B. Otros nombres (dímelos). |
| D3 | **Qué pasa con «Sprint», «VO₂max muy alto» y «Sobre-esfuerzo»** | **A.** Sprint se funde en «Capacidad anaeróbica»; «muy alto» desaparece (lo dice el medidor); «Sobre-esfuerzo» pasa a un **aviso aparte** («Carga muy alta») que no sustituye al beneficio. B. Mantener los tres como etiquetas. |
| D4 | **Fuerza y Workout** | **A.** Fuerza: chip fijo «Fuerza» sin efecto aeróbico/anaeróbico (la FC en fuerza no mide su estímulo); Workout se trata como cardio con FC. B. Todo como cardio. |
| D5 | **Sesiones sin streams** (solo resumen o Intervals) | **A.** Estimar con TSS e IF y marcar «Estimado»; el medidor anaeróbico se oculta. B. No mostrar beneficio. |
| D6 | **Qué se hace con «EPOC … ml»** | **A.** Quitarlo (jerga y unidad errónea). B. Dejarlo en el popover. |
| D7 | **Contexto del coach** (Fitness, Fatiga, Forma, carga de 7 días) | **A.** Usar los datos que Forma ya tiene cargados (sin consulta nueva). B. Coach solo con la propia sesión. |
| D8 | **Tono del coach** | **A.** Tuteo, directo y sin jerga, como el resto de Forma. B. Más técnico (con cifras). |

## 7. Propuesta de modelo mejorado

### 7.1 Principios
1. **Una sola fuente de carga:** la dosis es el TSS de `calculateActivityTSS` (potencia → FC → duración; ver `metricas.md` §2). Se acabó el EPOC propio.
2. **Las etiquetas salen del tiempo en zonas**, no de un IF medio.
3. **Lo que no se puede medir no se inventa:** sin potencia ni ritmo no hay efecto anaeróbico; sin datos suficientes no hay etiqueta.
4. **Puro y comprobable:** `trainingBenefit(act, streams, settings, context)` sin React, con constantes nombradas en un solo sitio.

### 7.2 Entradas y cálculo
- **Canal de intensidad** (primero el disponible): bici con vatios → % del FTP (`POWER_ZONES`); resto → % del LTHR (`LTHR_ZONE_PCT`) con los umbrales del deporte. Con vatios o ritmo en carrera se usan además para detectar esfuerzos.
- **Los porcentajes son sobre la sesión grabada** (sin pausas): con potencia, los 0 W cuentan como Z1; si todo es 0 W (medidor roto) se usan las bandas por FC. Un ritmo umbral inválido anula el efecto anaeróbico por ritmo.
- **Tiempo por zona**, ponderado por tiempo real (`streamTime.js`; pausas fuera, huecos > 30 s no cuentan): minutos en Z1, Z2, Z3, Z4 (+Z5a), Z5b+ (≥ 103 % LTHR o ≥ 106 % FTP).
- **Efecto aeróbico (0–5)** `= 5·(1 − e^(−carga / (L0·f)))`, con carga = TSS de la sesión, `L0 = 88` (valor inicial) y `f = clamp(CTL/40, 0,6; 2,0)` (forma del usuario; `f = 1` sin historial). Valores de partida: 20 TSS ≈ 1,0 · 31 ≈ 1,5 · 45 ≈ 2,0 · 90 ≈ 3,2 · 140 ≈ 4,1 · 200 ≈ 4,7. Crece con la duración (arregla F4) y baja si el usuario está más en forma (arregla F5).
- **Efecto anaeróbico (0–5)** solo con vatios o ritmo: esfuerzos de 10 s a 3 min con potencia ≥ 120 % del FTP (o velocidad ≥ 110 % de la umbral, solo si el ritmo viene de GPS fiable) y recuperación posterior; puntos por esfuerzo según su duración y exceso; mapa 0–5 con corte de 4 esfuerzos para ≥ 2,5. **Sin vatios ni ritmo → no medido (`null`)**, no 0 ni 5 (arregla F1 y F2).
- **Aviso «Carga muy alta»** si el TSS supera 2× el TSS típico del usuario en ese deporte (mediana de las últimas 6 semanas) o el efecto aeróbico ≥ 4,8.

### 7.3 Tabla de decisión (se evalúa en orden; gana la primera que cumple)
| # | Condición | Etiqueta |
|---|-----------|----------|
| 0 | Duración < 10 min o sin FC, potencia ni ritmo, y sin TSS | **Sin etiqueta** («Sin datos suficientes») |
| 0b | Deporte = fuerza (si D4 = A) | **Fuerza** (sin medidores) |
| 1 | Anaeróbico medido ≥ 2,5 **y** ≥ 4 esfuerzos cortos de ≥ 120 % del FTP / ≥ 110 % velocidad umbral | **Capacidad anaeróbica** |
| 2 | Tiempo ≥ 103 % LTHR (o ≥ 106 % FTP) ≥ 6 min **y** ≥ 15 % de la sesión | **VO₂ máx** |
| 3 | Z4 + Z5 (94–102 % LTHR / 91–105 % FTP) ≥ 10 min **y** ≥ 40 % de la sesión | **Umbral** |
| 4 | Z3 y superiores ≥ 20 min **y** ≥ 30 % de la sesión | **Tempo** |
| 5 | Aeróbico ≥ 1,5 | **Base aeróbica** |
| 6 | 1,0 ≤ aeróbico < 1,5 | **Mantenimiento** |
| 7 | Aeróbico < 1,0 | **Recuperación** |

Los cortes son valores iniciales a calibrar en el PR 1 con los datos reales (criterios en §8). El resultado de cada regla debe poder escribirse como un caso de prueba.

### 7.4 Comportamiento sin datos
| Situación | Qué se muestra |
|---|---|
| Streams con FC (sin potencia) | Todo, salvo el medidor anaeróbico («—» y una frase en el popover: «Sin potencia ni ritmo no se puede medir») |
| Streams con vatios o ritmo | Todo |
| Solo resumen (FC media o TSS/IF de Intervals) | Aeróbico estimado desde TSS e IF (IF < 0,55 → Recuperación; 0,55–0,75 → Base; 0,75–0,90 → Tempo; 0,90–1,05 → Umbral; > 1,05 → VO₂ máx, siempre con la duración mínima), marcado «Estimado»; sin anaeróbico |
| Sin nada o < 10 min | Sin chip; la tarjeta explica por qué en una línea |
| Streams parciales de arranque (`partialStreams.ts`) | Se piden los completos como hace el detalle, nunca se calcula con parciales |

### 7.5 Casos fijos para las pruebas unitarias (PR 1)
Series sintéticas a 1 Hz con perfil de ejemplo (LTHR 170, FC máx. 195, FTP 250, ritmo umbral 4:30, CTL 40 y 80).

| # | Sesión | Esperado |
|---|--------|----------|
| T1 | Rodaje suave 45 min a Z2 (carrera, solo FC) | Base aeróbica; aeróbico 1,9–2,4; anaeróbico `null` |
| T2 | Recuperación 25 min a Z1 | Recuperación; aeróbico < 1,0 |
| T3 | Tempo 20 min a Z3 dentro de 60 min (calentamiento y enfriamiento en Z1–Z2) | Tempo |
| T4 | 3×10 min a umbral con calentamiento de 20 min | Umbral |
| T5 | 5×4 min a VO₂ (Z5b+) con 3 min de recuperación | VO₂ máx |
| T6 | Fondo largo 2 h 30 a Z2 | Base aeróbica con aviso «Carga muy alta» si supera 2× lo habitual; aeróbico ≥ 3,5 |
| T7 | 10×30 s a 150 % del FTP con 90 s de recuperación (bici con potencia) | Capacidad anaeróbica; anaeróbico ≥ 2,5 |
| T8 | Bici sin potencia 90 min a Z1–Z2 con velocidad > 20 km/h | Base aeróbica; anaeróbico `null`; **no** «Sobre-esfuerzo» (regresión F1) |
| T9 | Bici con potencia 2 h a ~77 % del IF con picos puntuales | Base aeróbica (regresión del hallazgo de §4.2) |
| T10 | Senderismo 3 h a Z1 | Mantenimiento o Base aeróbica, nunca Recuperación (regresión F4) |
| T11 | Mismo entreno con CTL 40 y CTL 80 | El aeróbico con CTL 80 es menor (forma, F5) |
| T12 | Sin streams: 60 min, FC media 150, TSS de resumen | Etiqueta estimada coherente con el TSS; aeróbico > 0,5 (regresión F8, duración en minutos) |
| T13 | 8 min de carrera | Sin etiqueta |
| T14 | Fuerza 40 min (si D4 = A) | «Fuerza», sin medidores |
| T15 | Streams con huecos de pausa > 30 s | Las pausas no suman tiempo en zona |

Además: una prueba de **coherencia de nombres** entre el beneficio, el glosario y el coach (cada etiqueta tiene entrada en `GLOSSARY` y frase en el coach; ninguna cadena escrita a mano). Y los E2E de `AnalysisSidebar` solo se amplían si D1–D6 cambian el DOM.

## 8. Resumen del coach: propuesta

### 8.1 Estructura (2–4 frases, ≤ 280 caracteres en total, tuteo, sin jerga)
1. **Qué ha sido** (una frase): lo que la sesión te ha dado *sin nombrar el beneficio* (el chip ya lo hace) y sin repetir cifras visibles (IF, TSS, desacople, vatios). Ejemplo: «Un rodaje de los que suman sin gastar: justo lo que toca para ir construyendo base.»
2. **Cómo encaja** (una frase, si hay contexto): carga y forma frente a lo habitual. Ejemplo: «Es más larga que tus salidas de las últimas semanas y llegabas con fatiga alta.»
3. **Una observación propia de la sesión** (0–1 frase, solo si es relevante): desacople en sesiones estables de ≥ 45 min, caída de ritmo en la segunda mitad, ritmo progresivo. Sin porcentajes.
4. **Para mañana** (una frase siempre): tabla determinista con (beneficio, aviso de carga, forma, días duros seguidos).

### 8.2 Regla de «mañana» (tabla inicial)
| Situación | Recomendación |
|---|---|
| Aviso «Carga muy alta» o Forma ≤ −30 | «Mañana, descanso o muy suave de 30–40 min.» |
| VO₂ máx / Capacidad anaeróbica / Umbral y ya van 2 días duros seguidos | «Mañana toca suave o descanso: ya llevas dos días de calidad.» |
| VO₂ máx / Capacidad anaeróbica / Umbral (primer día duro) | «Mañana suave o descanso; la sesión de calidad ha hecho su trabajo.» |
| Tempo | «Mañana puedes repetir algo moderado o descansar; evita otra sesión de calidad.» |
| Base aeróbica | «Mañana puedes repetir o subir un punto si te encuentras bien.» |
| Mantenimiento / Recuperación | «Estás listo para calidad mañana si el plan lo pide.» |
| Sin contexto (sin Fitness/Fatiga) | Solo la fila por beneficio |

### 8.3 Por deporte
- **Bici con potencia:** puede aludir al esfuerzo sostenido y a picos si son nuevos (no vuelve a dar los vatios).
- **Bici sin potencia:** habla de pulso y duración; **no** de intensidad por potencia.
- **Carrera:** puede hablar de ritmo estable o fadiga en la segunda mitad (con ritmo/FC), sin IF.
- **Senderismo/caminata:** volumen y desnivel («día largo»), no calidad.
- **Fuerza:** una línea de descanso entre sesiones del mismo grupo y un «mañana» suave; sin beneficio aeróbico.
- **Sin datos:** una frase («Sin pulso ni potencia no puedo valorar el esfuerzo») y la sugerencia de «mañana» basada solo en el tipo.

### 8.4 Reglas de calidad (comprobables)
- Entre 2 y 4 frases; total ≤ 280 caracteres.
- No contiene el nombre del beneficio ni cifras visibles en otras tarjetas (IF, TSS, %, vatios).
- Es coherente con la etiqueta: un conjunto de pruebas por etiqueta × contexto («Recuperación» no puede decir «intensidad alta»; «Umbral» no puede decir «ligero»).
- Siempre incluye la línea «Para mañana».
- Todas las frases viven en un solo módulo (`coachSummary.js`) con la tabla de frases; el glosario da los nombres (no cadenas a mano).
- Se elimina el código muerto (`title`, `score`, `conclusion`) o se usa.

## 9. Requisitos funcionales
- [x] RF-1: el beneficio se calcula con el modelo de §7 y devuelve etiqueta, medidores (o `null`), aviso de carga y nivel de confianza («medido» / «estimado» / «sin datos»).
- [x] RF-2: la dosis aeróbica sale del TSS de `calculateActivityTSS` y se escala con el CTL del usuario.
- [x] RF-3: el medidor anaeróbico solo se calcula con vatios o ritmo; sin ellos es `null` y la interfaz muestra «—».
- [x] RF-4: las etiquetas salen de la tabla de §7.3 (primera regla que se cumple) sobre minutos en zonas.
- [x] RF-5: el modo sin streams usa TSS/IF, en minutos, y se marca como estimado.
- [x] RF-6: nombres y explicaciones de etiquetas, solo desde `utils/glossary.js`.
- [x] RF-7: el coach genera 2–4 frases deterministas, coherentes con la etiqueta, sin repetir cifras visibles, con «Para mañana».
- [x] RF-8: el coach usa Fitness, Fatiga, Forma y carga de 7 días de los datos ya cargados, y funciona sin ellos.
- [x] RF-9: la interfaz del detalle muestra el chip, los medidores (con «—» si no se miden), la nota «Estimado» y el resumen del coach, en 390 y 1440 px, claro y oscuro, sin desbordes.

## 10. Criterios de aceptación
- [x] Las 15 pruebas fijas de §7.5 pasan y cubren los fallos F1, F2, F4, F5, F8.
- [ ] Sobre la muestra real (misma consulta en solo lectura, con más actividades), ninguna etiqueta supera el 35 % de las carreras y «Mantenimiento» no supera el 25 %; **cero** bicis suaves con «Sobre-esfuerzo» ni «Capacidad anaeróbica»; el senderismo de 3 h no es «Recuperación». — **Parcial:** calibrado con 30 carreras (Base 11/30 ≈ 37 %, aceptado por revisión); no se repitió con una muestra mayor.
- [x] No existe ninguna cadena de etiqueta repetida a mano fuera de `glossary.js` (trinquete).
- [x] El texto del coach nunca contradice la etiqueta (batería de pruebas por etiqueta × contexto) y respeta §8.4.
- [x] `npm run verify` en verde y el CI < 5 min.
- [ ] Capturas antes/después en 390 y 1440 px, claro y oscuro, de: chip largo («Capacidad anaeróbica»), medidor con «—», sesión «Estimado», coach con 4 frases, sin streams. — **Parcial:** capturas del después en 390 y 1440 px, claro y oscuro (fuerza, sin etiqueta, chip largo, notas); sin «antes» ni caso «sin streams» real.

## 11. Diseño técnico
- **Utilidades:** nuevo `src/utils/trainingBenefit.ts` (modelo puro y constantes); `calculateTrainingEffect` pasa a ser un envoltorio o se elimina (sin usos fuera de `useActivityMetrics`); nuevo `src/utils/coachSummary.js` (sustituye a `coachInsights.js`) y `src/utils/sessionContext.js` (Fitness/Fatiga/Forma y carga de 7 días a partir de `calculatePMC`/`load.js`, sin consulta nueva).
- **Hooks:** `useActivityMetrics.js` (`trainingEffect`, `fitnessAnalysis`: se simplifica y se quitan campos muertos); el contexto llega desde la página con los datos ya en el almacén.
- **Componentes:** `AnalysisSidebar.jsx` (chip, medidores con `null`, marca «Estimado», tarjeta del coach de un solo párrafo + «Para mañana»). Sin otros archivos de interfaz.
- **Glosario:** `utils/glossary.js` con las 7 etiquetas y sus explicaciones (`titled()`).
- **Base de datos:** ninguna migración.
- **Fuera de alcance:** los archivos de la sesión `ui-menores` (calendario móvil, textos a 320 px, zonas de ritmo, hueco del hero de Rendimiento); `AdvancedAnalytics.jsx` solo pierde la importación muerta.

## 12. Pruebas
- **Unitarias:** `src/__tests__/unit/trainingBenefit.test.js` (T1–T15), `coachSummary.test.js` (reglas §8.4 y coherencia con cada etiqueta), `glossary.test.js` (trinquete de nombres), `sessionContext.test.js`.
- **Integración:** `AnalysisSidebar` con casos medido / estimado / sin datos / sin potencia.
- **E2E:** `e2e/` del detalle de actividad solo si cambia el DOM (`data-metric="impact"`, `data-detail="insights"`); sin capturas automáticas (AGENTS §8 bis).
- **Calibración (manual, no se versionan datos):** consulta de solo lectura con agregados, descrita en el PR 1.
- **Carril de verificación:** `fast` (`npm run verify`); revisión visual en el navegador integrado y con `e2e/support/mockApp.js`.

## 13. Riesgos
| Riesgo | Mitigación |
|---|---|
| El usuario ve que las etiquetas cambian en sesiones antiguas | Es un cálculo en vivo (no se guarda): se avisa en el PR y en `CHANGELOG`. |
| Cortes (`L0`, 6 min VO₂, 10 min umbral) no calibrados | Constantes nombradas y prueba de calibración sobre datos reales antes de dar el PR 1 por bueno. |
| FC con ruido o cinta suelta (picos falsos) | Filtrar valores fuera de 30–230 lpm y saltos > 40 lpm por segundo. |
| Ritmo de GPS irregular para detectar esfuerzos | El anaeróbico por ritmo solo con velocidad suavizada ≥ 10 s; si no, `null`. |
| Streams parciales de arranque | Se piden completos; no se calcula con parciales (§7.4). |
| Contexto del coach ausente en la primera carga | Funciona sin contexto (§8.2) y no consulta nada nuevo. |
| Frases largas en 320–390 px | Máximo 280 caracteres y revisión visual en 390 px. |
| Confusión de nombres con la tarjeta de impacto (B6) | Una sola fuente de nombres (`glossary.js`) y prueba de que el coach no los repite. |

## 14. Verificación en dispositivos
- **iPhone (390 px) y escritorio (1440 px), claro y oscuro:** chip con la etiqueta más larga sin desbordar; medidores con «—»; marca «Estimado»; tarjeta del coach de una columna en móvil y dos en escritorio; sin scroll horizontal; objetivos táctiles ≥ 44 px.
- Actividades de cada deporte: carrera con vatios, bici con y sin potencia, senderismo largo, fuerza, sesión sin streams.
- Comprobar la actividad de un día con carga muy alta (aviso) y otra de recuperación.

## 15. Notas
- Los números de §4 salen de una muestra pequeña; el diagnóstico es indicativo y hay que repetirlo con la implementación. No se ha tocado ningún dato y no se reproducen datos personales.
- Se comprobó que `calculateTrainingEffect` solo se usa desde `useActivityMetrics.js`; `AdvancedAnalytics.jsx` lo importa sin usarlo.

---
Versión: 0.1.0 — 2026-12-10
