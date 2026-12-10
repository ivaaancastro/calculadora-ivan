# Spec / Informe — B9 Integraciones de salud (investigación)

- **Rama:** `docs/b9-salud-investigacion` · **Tipo:** solo documentación, sin código.
- **Fecha de consulta de todas las fuentes:** 2026-12-10.
- **Estado:** pendiente de aprobación del propietario.

## 1. Pregunta

¿Cómo conseguir sueño, VFC, FC en reposo, peso, VO2max, pasos, SpO2 y readiness en Forma sin depender solo de intervals.icu?

**Hoy:** los datos llegan de intervals.icu a `wellness_data` (`useIntervalsSync.js` → `useWellnessQuery.js`, columnas `hrv, sleep_secs, sleep_score, resting_hr, weight, vo2max, readiness, steps, spo2`). Uso real: 1 atleta (el propietario), quizá pocos más.

**Criterio de decisión:** con 1–10 usuarios, el cuello de botella no es la técnica sino los **términos de cada API** (como pasó con Strava, D0): caché, copia permanente, análisis/IA, tope de usuarios y si se admite uso personal.

## 2. Resumen ejecutivo

1. **Apple Salud y Health Connect solo existen en el móvil.** Sin app nativa (Capacitor) no hay forma de leerlos desde la PWA. Eso es exactamente lo que B10 necesita decidir, y B9 le da un motivo concreto (ver §8).
2. **Las APIs directas de fabricante no compensan con 1–10 usuarios:** Garmin exige empresa y aprobación manual (y su programa estuvo pausado en 2026); WHOOP prohíbe en sus términos «crear bases de datos o copias permanentes»; Oura exige membresía al usuario y tiene tope de 10 usuarios sin aprobación; Fitbit se apagó el 2026-10-30 y migra a Google Health API.
3. **Los agregadores son caros para este tamaño** (Terra desde 499 USD/mes; Junction 300 USD/mes) y para Apple/Android igualmente exigen SDK móvil.
4. **intervals.icu ya es un agregador gratuito** (Garmin, Polar, Suunto, COROS, Oura, WHOOP, Huawei, Amazfit; Apple Salud vía apps puente). Lo más barato y seguro es ampliar lo que ya trae y añadir un camino de subida manual.
5. **Riesgo vigente que hay que vigilar:** intervals.icu avisó (2026-10-09) de que «probablemente» tendría que bloquear el acceso a datos de Garmin por API y el 2026-10-14 habló de «un camino más fácil»; no se pudo confirmar el estado actual. Ver decisión D-B9-2.

## 3. Fuentes y fiabilidad

Se marca cada dato: **[O]** leído en página oficial; **[T]** de blog o agregador de terceros (orientativo); **[?]** no verificado. Páginas JS (Apple, Garmin, Oura v2, intervals.icu swagger) no se pudieron leer con el lector; lo que dependa de ellas queda como [T] o [?].

## 4. Plataformas del dispositivo

### 4.1 Apple Salud / HealthKit
- HealthKit es una API local de iOS; **no hay acceso desde web ni PWA** [T: el README de [@capgo/capacitor-health](https://github.com/Cap-go/capacitor-health) dice «not available on web»; la página de HealthKit de Apple es JS y no se pudo leer]. Hace falta app nativa.
- **Cuenta de desarrollador:** 99 USD/año ([Apple Developer Program](https://developer.apple.com/programs/) [O]). Cuenta gratuita permite probar en el propio dispositivo con Xcode [O]; la caducidad de 7 días de los perfiles gratis es [?] (conocida, no verificada aquí).
- **App Review** ([guidelines](https://developer.apple.com/app-store/review/guidelines/) [O/resumen]): HealthKit debe usarse con fines de salud y forma física (2.5.1); los datos de salud no pueden usarse para publicidad, marketing ni minería de datos (5.1.3) ni guardarse en iCloud; hace falta política de privacidad (5.1.1) con retención, borrado y revocación; apps que midan SpO2 «solo con los sensores del dispositivo» no se admiten (1.4.1), y hay que explicar datos y metodología si se afirma precisión. Servir datos propios a su propio usuario («beneficio directo») es compatible; el almacenamiento general en servidor propio no se cita expresamente [?].
- **Cadenas de uso** `NSHealthShareUsageDescription` y similares [T]; etiqueta de privacidad de App Store: [?].
- **Plugins Capacitor:**

| Plugin | Plataformas | Datos | Licencia | Estado |
|---|---|---|---|---|
| [@capgo/capacitor-health](https://github.com/Cap-go/capacitor-health) | iOS + Android | sueño, VFC, FC reposo, SpO2, pasos, peso, VO2max, +~25 | MPL-2.0 | v9 mantenida; el README dice «built and maintained with AI»; fechas de release no visibles [?]; ~35 estrellas |
| [@perfood/capacitor-healthkit](https://github.com/perfood/capacitor-healthkit) | solo iOS | calorías, pasos, peso, sueño; sin VFC/SpO2/FC reposo/VO2max | MIT | ya no acepta PRs en main; v2 en alfa |

  Conclusión: existe un plugin que cubre las 8 métricas en iOS y Android, pero con comunidad pequeña. Habría que fijar versión y revisar el código antes de adoptarlo; como último recurso, un plugin Swift propio (~100 líneas) es viable.
- **Exportación manual:** Apple Salud permite exportar `export.zip` (`export.xml`) desde la app [T/conocido; no verificado en página oficial]. Es el camino sin app nativa.

### 4.2 Google Health Connect / Fit
- **Google Fit REST:** descontinuado; nuevas altas cerradas desde 2024-05-01 y fin de servicio previsto a finales de 2026 ([comparison guide](https://developer.android.com/health-and-fitness/health-connect/comparison-guide), [sahha](https://sahha.ai/blog/google-fit-api-sunset-migration/) [T]). **Tratar como muerto.**
- **Health Connect:** almacén **en el dispositivo**, Android 9+ (SDK 28) [O: [developer.android.com](https://developer.android.com/health-and-fitness/health-connect)]. Sin acceso web ni servidor [O: la documentación no ofrece ninguno]. Lectura por permisos de ejecución, no OAuth. Historial por defecto limitado a ~30 días salvo permiso de historial [T: README capgo]. Para publicar en Google Play hay declaración de permisos de salud [?].
- **Google Health API** (nube): «la siguiente generación de la Fitbit Web API», OAuth 2.0 de Google, cubre Fitbit, Pixel Watch y dispositivos de terceros [O: [developers.google.com/health](https://developers.google.com/health)]. No se verificó que dé acceso a datos de Health Connect.

### 4.3 Fitbit
- La Fitbit Web API «se apaga el 30 de octubre de 2026» [O: [dev.fitbit.com](https://dev.fitbit.com/)]; hoy (2026-12-10) ya no funciona. Sustituta: Google Health API con tipos de datos: sueño, VFC (diaria e intervalos), FC en reposo diaria, SpO2 diaria, VO2max diario, pasos, FC [O: [data-types](https://developers.google.com/health/data-types)]. Tokens no transferibles: re-consentimiento. Verificación OAuth de scopes sensibles, tope de usuarios, coste y términos de almacenamiento: [?]. Solo sirve si el usuario tiene Fitbit/Pixel Watch.

## 5. APIs directas de fabricantes

| Fabricante | Datos relevantes | Acceso | Coste | Términos / riesgo |
|---|---|---|---|---|
| **Garmin** (Health API) | sueño, estrés, Body Battery, SpO2, FC, pasos, respiración [O: [overview](https://developer.garmin.com/health-sdk/overview/)]; VFC/FC reposo/VO2max no figuran en esa lista | Programa de partners, **aprobación manual, solo personas jurídicas**, sin uso personal [T: [Terra](https://tryterra.co/blog/garmin-connect-developer-program-pause), [resumen de búsquedas](https://nirmitee.io/blog/garmin-api-integration-guide/)]; programa **pausado** en septiembre 2026 y reabierto el 2026-10-21 con niveles Personal/Starter/Enterprise [T, conflictivo]; páginas oficiales no legibles [?] | Evaluación gratis; uso comercial: tarifa o pedido mínimo de dispositivos [O, Health SDK] | **Alto**: requisitos de empresa, términos no verificados, política cambiante |
| **WHOOP** | recuperación (VFC, FC reposo, SpO2), sueño, esfuerzo, peso, entrenos [O: [developer.whoop.com/api](https://developer.whoop.com/api)] | OAuth; WHOOP puede limitar el número de usuarios, sin cifra publicada [O] | Gratis «actualmente» [O] | **Muy alto**: prohíbe «construir bases de datos o crear copias permanentes», guardar caché más allá de la cabecera, y entrenar modelos de IA [O: [términos](https://developer.whoop.com/api-terms-of-use/), vigentes desde 2026-10-06]. Choca con `wellness_data` |
| **Oura** | readiness, sueño, FC, SpO2, VO2max, edad cardiovascular [T: [guía](https://nirmitee.io/blog/oura-api-integration-guide/)]; scopes en [O: [auth](https://cloud.ouraring.com/docs/authentication)] | OAuth2 (tokens personales **obsoletos**) [O]; **tope de 10 usuarios** sin aprobación [O]; Gen3+ exige membresía activa [O: [soporte](https://support.ouraring.com/hc/en-us/articles/4415266939155-The-Oura-API)] | Sin coste de desarrollador [T]; membresía para el usuario | Medio. Términos de 2026-06-08 prohibirían pasar datos a modelos de IA [T: Terra], sin verificar |
| **Polar** (AccessLink) | ejercicios, actividad diaria, FC continua, sueño, Nightly Recharge, Cardio Load [O: [accesslink](https://www.polar.com/accesslink-api/)]; VFC no en el índice leído | Cualquier usuario de Polar Flow crea un cliente, sin aprobación vista [O] | Gratis «por ahora» [O: [API Agreement](https://www.polar.com/en/legal/polar-api-agreement)] | Medio-bajo: al terminar hay que borrar todas las copias; exige atribuir a Polar; límites generosos (500+20·usuarios / 15 min) |
| **Fitbit / Google Health** | ver §4.3 | OAuth Google | [?] | La legacy ya no existe; migración con re-consentimiento |
| **Withings** | peso, composición, FC, SpO2, sueño, actividad [O: [developer.withings.com](https://developer.withings.com/)]; VFC/FC reposo [?] | «API pública para individuos y socios sin contrato», OAuth2 [O] | [?] (hay página de planes no legible) | Bajo-medio; términos de almacenamiento [?]. Útil para **peso** |
| **COROS** | [?] (página oficial devolvió 403) | [T] solicitud a COROS, orientada a empresas | [?] | No verificable. Sale vía intervals.icu |
| **Suunto** | entrenos con FIT y muestras (FC, R-R, potencia); sueño/recuperación no mencionados [O: [apizone](https://apizone.suunto.com/)] | **Sin uso personal**, solo empresas; revisión semanal, hasta 2 semanas [O] | Gratis [O] | No válido para uso personal |

**Lectura:** ninguna API directa combina las 8 métricas con acceso personal sin trabas. El único candidato razonable para un hobbyist es **Polar** (si el propietario o sus usuarios usan Polar) y **Withings** para el peso. WHOOP queda descartado por términos; Garmin y Suunto por exigir empresa.

## 6. Agregadores

| Agregador | Coste (oficial) | Apple/Android | Datos | Riesgos |
|---|---|---|---|---|
| [Terra](https://tryterra.co/pricing) | **desde 499 USD/mes** (399 anual); 100 000 créditos; sin plan gratis, devolución a 30 días [O] | requiere SDK móvil propio [O] | actividad, sueño, cuerpo, diario; VFC/readiness [?] | WHOOP, Dexcom, Strava, etc. requieren **tus propias claves** [O]; coste desproporcionado |
| [Rook](https://tryrook.io/) | sin cifras verificadas; sandbox gratis [O] | SDK móvil [O] | Garmin, Oura, Polar, WHOOP, Withings, Fitbit, Apple, Health Connect [O] | precio opaco; contratos |
| [Junction (antes Vital)](https://www.junction.com/pricing) | **300 USD/mes** (hasta 500 usuarios); sandbox gratis [O] | [?] | métricas normalizadas [O] | sin plan gratis |
| [Open Wearables](https://openwearables.io/) | **gratis, MIT, autoalojado** [O] | SDK iOS/Android/Flutter/RN [O] | Garmin, WHOOP, Oura, Polar, Suunto, Withings, Fitbit, Apple, Health Connect, Samsung [O] | **tú registras las credenciales de cada proveedor** en tu nombre [O], es decir, heredas todos los términos y aprobaciones de §5; hay que alojarlo (otro servicio que mantener) |
| Spike, Sahha, Thryve | no investigados | | | fuera de alcance |

**Lectura:** los agregadores resuelven la ingeniería, no los términos ni la aprobación del proveedor, y para Apple/Android siguen necesitando app nativa. Con 1 atleta no compensan.

## 7. Alternativa de bajo coste

### 7.1 Ampliar lo que ya trae intervals.icu
- intervals.icu sincroniza solo desde Garmin, Polar, Suunto, COROS, Huawei, Amazfit, Oura y WHOOP [T: [intervals.icu/features/wellness](https://www.intervals.icu/features/wellness/)], con WHOOP cada ~8 h [T]. **Apple Salud no tiene vía nativa**; hay puentes de terceros (HealthFit, Health Sync, [IntervalsWellnessSync](https://forum.intervals.icu/t/intervalswellnesssync-simple-apple-watch-health-data-sync-to-intervals-icu/125843)) [T]. Health Connect: no confirmado [T/?].
- **Términos** (borrador con vigencia 2026-12-31 [O: [intervals.icu/api-terms](https://www.intervals.icu/api-terms/)]): clave personal válida para «datos a los que estés autorizado», pero **las apps para varios usuarios deben usar OAuth** y no recopilar claves personales; uso comercial y de IA permitidos con base legal; datos de Strava excluidos de la API. Hoy Forma guarda la clave personal de cada usuario en su perfil: con 1–2 atletas es aceptable, **con más habrá que migrar a OAuth de intervals.icu** (ver D-B9-3).
- Límites con clave: 5000 peticiones/día y 2500 por 15 min [O: [foro](https://forum.intervals.icu/t/api-access-to-intervals-icu/609)].
- **Lista de campos de wellness** (restingHR, hrv, sleepSecs, spO2, vo2max, steps, readiness…): no verificada en página oficial (la documentación es JS) [?]. Primer trabajo de implementación: leer el esquema real (OpenAPI) y mapear. Hoy `useIntervalsSync.js` ya mapea los campos que Forma usa.

### 7.2 Subida manual
- **FIT/CSV de wellness:** Garmin Connect y otros exportan CSV de sueño/FC; esfuerzo bajo-medio por parser. Útil como **respaldo** igual que D0 con Strava. [Esfuerzo: 1 PR.]
- **`export.xml` de Apple Salud:** se puede procesar **en el navegador** (archivo de cientos de MB: habría que leerlo en streaming y filtrar solo 8 tipos de registro). Sin app nativa, sin cuenta Apple, sin revisión. Inconveniente: es manual y por lotes. [Esfuerzo: 1–2 PR.]
- **Atajo de iOS (Shortcuts)** que publique datos del día a una Edge Function propia con token del usuario: automatizable sin app, pero depende de que el usuario configure el atajo [T/idea; no verificado en este informe].

## 8. Tabla comparativa

Escala: esfuerzo en PRs (S ≤2, M 3–5, L >5); coste anual aproximado; riesgo legal B/M/A.

| Ruta | Datos (de las 8) | Esfuerzo | Coste | Riesgo legal | App nativa |
|---|---|---|---|---|---|
| intervals.icu (hoy) + completar campos | las 8 si el dispositivo las sube | S | 0 | B (OAuth si >pocos usuarios) | No |
| Subida manual `export.xml` / CSV | las 8 desde Apple Salud | S–M | 0 | B | No |
| Capacitor + HealthKit/Health Connect | las 8 | L | 99 USD/año + Play 25 USD único [T/conocido] | M (App Review, privacidad) | **Sí** |
| Polar AccessLink | sueño, recuperación, FC, pasos; VFC/peso [?] | M | 0 | M | No |
| Withings (peso) | peso, SpO2, FC, sueño | M | [?] | B–M | No |
| Oura directo | casi todas | M | 0 + membresía | M (10 usuarios, IA) | No |
| WHOOP directo | VFC, FC reposo, SpO2, sueño, peso | M | 0 | **A** (sin copias permanentes) | No |
| Garmin Health API | sueño, SpO2, pasos, estrés; resto [?] | L | [?] | **A** (empresa, aprobación) | No |
| Suunto/COROS directo | [?] | L | [?] | **A** | No |
| Fitbit → Google Health API | las 8 si hay Fitbit | M | [?] | M | No |
| Terra / Junction | las 8 | M | **3 600–6 000 USD/año** | M | Sí (para Apple/Android) |
| Open Wearables (autoalojado) | las 8 | L | 0 + alojamiento | M–A (heredas términos) | Sí (para Apple/Android) |

## 9. Recomendación priorizada (2–3 rutas)

**Ruta 1 — Ahora, sin código nativo (recomendada de partida): «intervals.icu bien aprovechado + subida manual».**
(a) Verificar el esquema real de wellness de intervals.icu y completar columnas que falten (en `wellness_data`); (b) importador en navegador de `export.xml` de Apple Salud (8 tipos) y de CSV genérico como respaldo ante un posible bloqueo de Garmin en intervals.icu; (c) estado claro en Salud: «datos simulados» solo cuando no hay ninguno.
Por qué: cero coste, cero aprobaciones, sin riesgo de términos de fabricante y reaprovecha el modelo de datos actual.

**Ruta 2 — Con B10: lectura nativa de HealthKit/Health Connect vía Capacitor.**
Es la única vía que da las 8 métricas, automática, para Apple Watch y Android, **sin depender de ningún tercero** y con datos que pertenecen al usuario. Coste: cuenta Apple 99 USD/año, revisión de App Store, política de privacidad y plugin con comunidad pequeña (@capgo/capacitor-health o plugin Swift propio). Solo tiene sentido si el propietario decide publicar una app iOS en B10.

**Ruta 3 — Solo si hay demanda: una API directa, Polar o Withings.**
Polar (gratis, autoservicio) para atletas de Polar; Withings para peso. **No** WHOOP (términos), **no** Garmin/Suunto (empresa), **no** agregadores de pago (Terra, Junction) con este número de usuarios. Open Wearables solo si se llegara a >10 usuarios con varios fabricantes.

## 10. Qué desbloquea para B10
- **Capacitor deja de ser opcional-estético y pasa a tener caso de uso funcional**: HealthKit solo se lee desde nativo, por lo que la Ruta 2 de B9 depende de que B10 incluya Capacitor.
- **Entradas para el alcance de B10:** cuenta Apple Developer (99 USD/año), entitlement de HealthKit, textos de uso, política de privacidad con retención/borrado/revocación, evitar afirmaciones de «medición de SpO2» (1.4.1) y no usar datos de salud para marketing (5.1.3).
- Si el propietario descarta iOS nativo, B10 queda reducido a marca y PWA y B9 se resuelve con la Ruta 1.

## 11. Decisiones para el propietario

| Id | Pregunta | Opciones | Recomendación |
|---|---|---|---|
| D-B9-1 | ¿Qué ruta se hace primero? | A) Ruta 1 (intervals.icu + manual); B) Ruta 2 con B10; C) Ruta 3 | **A ahora; B si decides publicar app iOS** |
| D-B9-2 | ¿Qué dispositivo usas hoy y quién más va a usar Forma? | Garmin / Apple Watch / Polar / Oura / otro; 1 / 2–10 / >10 usuarios | Dato necesario. Si es Garmin vía intervals.icu, comprobar su estado ante el aviso de bloqueo |
| D-B9-3 | ¿Migrar la clave personal de intervals.icu a OAuth? | Ahora / cuando haya >2 usuarios / nunca | **Cuando entren usuarios ajenos** (los términos exigen OAuth para apps multiusuario; vigencia 2026-12-31) |
| D-B9-4 | ¿Aceptas descartar WHOOP, Garmin directo, Suunto, COROS y agregadores de pago? | Sí / No | **Sí** (términos o coste desproporcionados) |
| D-B9-5 | ¿Publicar app iOS en B10 (99 USD/año + revisión)? | Sí / No / más tarde | Depende de D-B9-2: **sí** si usas Apple Watch; si tu dispositivo es Garmin/Polar, **no hace falta** para B9 |
| D-B9-6 | ¿Importador de `export.xml` en el navegador? | Sí / No | **Sí**, como respaldo gratuito |

## 12. Límites de este informe
- Garmin (programa y requisitos exactos), Oura (términos de almacenamiento y esquema v2), COROS (403), Withings (planes y términos), Health Connect (listas de tipos y declaración de Play), Apple (HealthKit y privacidad) y los campos de wellness de intervals.icu **no se pudieron verificar en página oficial**; están marcados [T]/[?]. Antes de implementar cualquier ruta, la sesión de B9-impl debe confirmarlos en fuente oficial.
- No se hicieron llamadas autenticadas ni a APIs de terceros con credenciales ni a producción.
