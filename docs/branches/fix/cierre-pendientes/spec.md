# Spec — Cierre de pendientes: atribución de Garmin, etiquetas en inglés y clave de Gemini

- **ID:** `fix-cierre-pendientes`
- **Rama:** `fix/cierre-pendientes` (desde `origin/develop` @ `27538c9`)
- **Fecha:** 2026-12-14
- **Estado:** implementada (D1–D3 = A, D4 = B, D5 = B, D6 = A; confirmadas el 2026-12-14). Falta comprobar `icu_garmin_download_wellness` con la cuenta del propietario

## 1. Objetivo

Cerrar tres pendientes pequeños antes de B10: atribuir a Garmin los datos que lo requieren, quitar el inglés visible de las estadísticas de potencia y ritmo, y eliminar las referencias a `VITE_GEMINI_API_KEY`.

## 2. Contexto (verificado el 2026-12-14)

### 2.1 Qué exigen las fuentes oficiales

**Términos de la API de intervals.icu** (<https://www.intervals.icu/api-terms/>), **vigentes desde el 2026-12-31**:
- Cláusula 11.2: conservar las marcas de origen y el nombre del dispositivo **cuando la respuesta de la API los incluya**, y usarlos para cumplir la atribución.
- Anexo 1.5: los datos de origen Garmin están sujetos a atribución «cuando proceda»; hay que revisar los avisos vigentes.
- **No fijan texto, logotipo ni ubicación**, ni enlazan las guías de Garmin. Remiten a la documentación; en la documentación de la API y en el hilo oficial del foro no hay texto de atribución.

**Guías de marca de la API de Garmin** (V 6.30.2025, <https://developer.garmin.com/downloads/brand/Garmin-Developer-API-Brand-Guidelines.pdf>). Obligan a los licenciatarios del programa de Garmin; Forma no lo es, así que se toman como referencia de lo que significa «atribuir»:
- Texto: «Garmin [modelo]»; si la API no da el modelo, solo **«Garmin»**. El logotipo es opcional.
- Ubicación: junto o justo debajo del título principal de la vista, visible sin desplazarse. **Nunca** en tooltips, notas al pie ni desplegables. Vale una sola vez en la cabecera para vistas con muchas entradas.
- Datos derivados o combinados: atribuir a Garmin como fuente contribuyente, sin dar a entender que Garmin avala datos de otros dispositivos.

**Logotipos:** no se usan. No hay permiso verificado.

### 2.2 Qué sabe Forma del origen

| Dato | Cómo entra | ¿Se sabe el dispositivo? |
|---|---|---|
| Bienestar (sueño, VFC, FC reposo, peso, VO₂max, pasos, SpO₂…) | intervals.icu `/wellness` → `wellness_data` | **No.** El esquema de wellness de intervals.icu no tiene ningún campo de origen ni dispositivo; `source` en Forma siempre es `'intervals'`. Puede ser Garmin, Oura, Whoop o manual. |
| Ajustes de la cuenta de intervals.icu | `/athlete/{id}` (Forma ya lo pide al sincronizar) | A nivel de cuenta: el OpenAPI lista `icu_garmin_download_wellness`, `icu_garmin_health` y otros. **Significado y valores sin verificar** con una cuenta real. Dice si Garmin está conectado, no de dónde viene cada dato. |
| Actividades | Strava (`useStravaSync`) o alta manual. **Nunca** desde intervals.icu | **No.** No se guarda ningún campo de dispositivo ni de origen Garmin. Guardarlo exigiría migración. |

**Con certeza solo se puede afirmar:** «estos datos llegan vía intervals.icu». Que sean de Garmin es, como mucho, una inferencia a nivel de cuenta.

### 2.3 Inglés visible en `fitnessStatsEngine.ts`
- `'Sprint'` (área y «Sprint por debajo de la media»): visible en Rendimiento → Perfil de potencia.
- Categorías de referencia `World Class`, `Cat 1 / Elite`, `Cat 2`–`Cat 5`, `Untrained`: visibles en el tooltip de esa gráfica.
- `'Easy'` y «race pace» (`calculateDanielsPaces`): **no se ven en ninguna pantalla**; la función solo se importa (sin usarse) en `AdvancedAnalytics.jsx`.
- Ningún dato guardado (BD o `localStorage`) depende de estos textos. Sí dependen en memoria los nombres de categoría: son claves de la serie en `useFitnessAnalytics.js` y están repetidos en `PowerProfileCard.jsx`.

### 2.4 Gemini
No existe `src/services/ai`. `VITE_GEMINI_API_KEY` solo se lee en `src/main.jsx` para avisar por consola; si está definida en el entorno de build, Vite la tiene disponible para incrustarla. También figura en `.env.example`, `playwright.config.js`, `README.md`, `docs/guides/como-contribuir.md`, `docs/api/servicios.md` y `docs/architecture/arquitectura.md`.

## 3. Requisitos

- **RF1:** Donde se muestren datos de bienestar reales de una cuenta con Garmin, se ve una atribución en texto, según D1 y D2. Nunca con datos de demostración ni sin datos.
- **RF2:** Sin logotipos ni nombres de modelo (no se conocen).
- **RF3:** Ningún texto en inglés visible del motor de estadísticas (D4, D5).
- **RF4:** Ninguna referencia a `VITE_GEMINI_API_KEY` ni a Gemini como servicio en código, configuración y documentación vigente (D6).

## 4. Decisiones (D1 = A, D2 = A, D3 = A, D4 = B, D5 = B, D6 = A)

### D1 — Cómo saber que es Garmin
- **A (recomendada):** consultar el perfil de atleta de intervals.icu y atribuir solo si la cuenta tiene activada la descarga de bienestar de Garmin (`icu_garmin_download_wellness`). Una consulta en caché al abrir Salud; sin migración. Si el dato falta o falla: «Datos vía intervals.icu», sin nombrar a Garmin. Primer paso: comprobar el valor con tu cuenta.
- **B:** mostrar siempre «Garmin» cuando los datos vengan de intervals.icu. Sin peticiones; falso para quien use Oura o Whoop.
- **C:** «Datos vía intervals.icu (pueden incluir Garmin)». Siempre cierto, pero no es una atribución en el formato de Garmin.

### D2 — Dónde se muestra
Texto: **«Incluye datos de Garmin vía intervals.icu»**, visible, nunca en tooltip.
- **A (recomendada):** bajo el título de Salud (cubre Hoy, Historial y el panel de Salud de Inicio), en la fila «VO₂max del dispositivo» de Analítica avanzada y en la tarjeta de intervals.icu de Perfil.
- **B:** además, en todas las vistas con cifras derivadas (Rendimiento, Inicio, Calendario), porque la FC en reposo y el peso sincronizados entran en algunos cálculos. Más conforme a la guía de Garmin y bastante más ruido.

### D3 — Actividades grabadas con Garmin que llegan por Strava
- **A (recomendada):** no atribuir. No llegan vía intervals.icu y Forma no sabe cuáles son de Garmin. Queda anotado: los términos de Strava sobre atribución de Garmin **no se han comprobado**.
- **B:** aviso genérico en la tarjeta de Strava de Perfil.

### D4 — Traducción de «Sprint» y de las categorías
- **A (recomendada):** «Esprint» / «Esprint por debajo de la media»; «Clase mundial», «Cat. 1 / Élite», «Cat. 2»…«Cat. 5», «Sin entrenar».
- **B:** dejar «Sprint» (préstamo habitual en ciclismo) y traducir solo las categorías.

### D5 — `calculateDanielsPaces` (no se ve)
- **A (recomendada):** traducir («Suave», «ritmo de carrera») y quitar el import sin uso.
- **B:** borrar la función y su tipo.

### D6 — Alcance de Gemini
- **A (recomendada):** código, configuración y documentación vigente (los seis ficheros de §2.4). No se tocan specs antiguas, CHANGELOG, `AGENTS.md`, `.opencode/` ni `docs/roadmap/`.
- **B:** solo `.env.example`, `src/main.jsx` y `playwright.config.js`.

## 5. Criterios de aceptación
- Con cuenta Garmin (simulada en tests): atribución visible en los sitios de D2; sin Garmin, con datos demo o sin datos: no aparece «Garmin».
- A 320 px no se corta ni desborda.
- Perfil de potencia sin texto en inglés (salvo «Sprint», préstamo que se mantiene, y «Cat.»).
- `grep -ri gemini` sin resultados en los ficheros de D6.
- `npm run verify` en verde; CI por debajo de 5 minutos; sin migraciones ni capturas de regresión.

## 6. Fuera de alcance
Logotipo y modelo de dispositivo, origen de actividades (migración), integración directa con Garmin, exportaciones (Forma no tiene), rotación de claves y variables de Vercel.

## 7. Riesgos y notas
- Los términos entran en vigor el **2026-12-31**: la atribución solo cuenta en producción si hay release a `main` antes.
- El 9-10-2026 intervals.icu avisó de que probablemente bloquearía los datos de Garmin en su API; no hay confirmación posterior.
- Si `VITE_GEMINI_API_KEY` sigue definida en Vercel, conviene borrarla (acción del propietario).
