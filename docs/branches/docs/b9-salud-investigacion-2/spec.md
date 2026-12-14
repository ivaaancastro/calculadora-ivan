# Spec / Informe v2 — B9: Garmin, Google y Apple Salud, y cómo tenerlos gratis

- **Rama:** `docs/b9-salud-investigacion-2` · solo documentación, sin código.
- **Fecha de consulta:** 2026-12-10. Amplía [`../b9-salud-investigacion/spec.md`](../b9-salud-investigacion/spec.md) (v1, PR #243).
- **Origen:** el propietario respondió a D-B9-2: usa **Garmin** (principal) y quiere además **Google (Fitbit/Health API)** y **Apple Salud**, buscando la vía **gratis**.
- **Marcas:** **[O]** leído en fuente oficial; **[T]** tercero/inferencia; **[?]** no verificado. Las páginas JS de Garmin, Apple HealthKit y varias de soporte siguen sin abrirse; se usaron el OpenAPI de intervals.icu, el registro npm, GitHub y las versiones `.md.txt` de Google.

## 1. Resumen ejecutivo

| Servicio | ¿Gratis? | Mejor camino gratis | Automático |
|---|---|---|---|
| **Garmin** | **Con condiciones** | A) intervals.icu (ya funciona, riesgo de bloqueo); B) **Garmin Connect Developer Program «Personal»**: clave personal, solo tu propia cuenta, pull | A sí; B sí (si se confirma) |
| **Google** (Fitbit / Pixel / Health Connect) | **Con condiciones** | Google Health API en modo pruebas (tú como usuario de prueba, hasta 100) — solo si tienes dispositivo Fitbit/Pixel Watch o Health Connect llega a la nube [?] | Sí, con renovación de token cada 7 días en pruebas |
| **Apple Salud** | **Con condiciones** | Importador de `export.xml` en el navegador (0 €) o puente gratuito a intervals.icu (IntervalsWellnessSync, beta gratis) | Manual / semiautomático |

Hallazgos que cambian el informe v1:
1. **Garmin sí tiene un nivel «Personal» abierto a individuos** [O]: acceso a *tus propios* datos de Garmin Connect (actividad JSON y FIT, salud JSON, salud de la mujer JSON), **solo pull**, con clave y tokens personales generados en los ajustes de Garmin Connect. La v1 dijo «solo empresas» (fuentes de terceros): **era incorrecto para este nivel**. Siguen sin verificarse tarifas, aprobación y las métricas exactas de «Health Data».
2. **intervals.icu liga el aviso de Garmin con ese programa:** «habrá un camino más fácil para individuos y apps» como parte de la «reapertura planificada del Garmin Connect Developer Program» (14-oct-2026) [O]. No hay aviso posterior de bloqueo en la lista de novedades (última: 2026-12-08) [O]. Se mantiene como riesgo medio.
3. **Los nombres de campos de wellness de intervals.icu ya están verificados** en su OpenAPI [O] (§3.3): confirman que Forma puede obtener las 8 métricas desde allí.
4. **Google Health API: tope de 100 usuarios y refresh token de 7 días en pruebas** [O]. Health Connect **no tiene acceso web** [O].
5. **Apple: cuenta gratuita = apps que caducan a los 7 días, 3 dispositivos, 3 apps** [O]; si HealthKit está permitido en cuenta gratuita no se pudo leer [?].

## 2. GARMIN

### 2.1 Garmin Connect Developer Program (oficial)
Fuente: [overview](https://developer.garmin.com/gc-developer-program/overview/) [O]. Las páginas `/`, `/personal/`, `/health-api/`, FAQ y «getting started» están vacías (JS) o dan 404 [?].

| Nivel | Qué incluye | Entrega | Historial | Usuarios | Coste |
|---|---|---|---|---|---|
| **Personal** | «Acceso seguro a tus propios datos de Garmin Connect»: Activity (JSON y FIT), Health (JSON), Women's Health (JSON) | **Solo pull** | [?] | solo tú | no figura [?] |
| **Business Starter** | Activity, Health, Training, Courses, Women's Health | **Solo push** (requiere endpoint público) | **No incluido** | «Limitado» | [?]; se solicita por formulario |
| **Business Enterprise** | + Golf; push o ping/pull; soporte | push/ping/pull | «1 mes +» | ilimitado | «a medida», sin precio público |

- **Acceso Personal:** clave y tokens personales generados en Garmin Connect → Ajustes (`/app/settings/personalApiToken`) [O, página overview].
- **Sin verificar (crítico):** si el nivel Personal tiene aprobación, tarifa o condiciones de uso comercial; qué resúmenes devuelve «Health Data» (dailies, sueño, estrés, Body Battery, HRV, SpO2, VO2max) [?]. Hay que abrir la página `/personal/` en un navegador o preguntar a Garmin.
- **Encaje con Forma:** como Personal es «tus propios datos», encaja con **un solo atleta**. Para varios usuarios haría falta Business Starter/Enterprise (empresa, términos a medida): fuera de coste 0.
- **Anterior (v1):** Health SDK = comercial, tarifa o pedido mínimo [O]. Otro producto; no aplica.

### 2.2 Exportación manual desde Garmin
- Exportación RGPD («Gestión de datos» de la cuenta) exige iniciar sesión y la página no se pudo leer [?]; los formatos (JSON/CSV/FIT) y el contenido de wellness [?]. Es el camino **manual gratuito** si Personal no sirve; hay que probarlo con la cuenta del propietario antes de diseñar el importador.
- Exportar CSV de actividades/sueño desde Garmin Connect web: [?].

### 2.3 Vía intervals.icu (lo que ya hay)
- Sincroniza automáticamente desde Garmin, Polar, Oura, Amazfit, Huawei «y más» [O: [wellness](https://www.intervals.icu/features/wellness/)].
- **Estado del bloqueo:** 9-oct-2026: «probablemente tendremos que bloquear el acceso a datos de Garmin vía API pronto»; 14-oct: «habrá un camino más fácil…» [O: [foro](https://forum.intervals.icu/t/api-access-to-intervals-icu/609)]. **Sin confirmación de bloqueo** a 2026-12-10. Primera página de novedades sin título de Garmin [O].
- **Términos** (vigentes **2026-12-31**) [O: [api-terms](https://www.intervals.icu/api-terms/)]: cl. 7.4, pueden «restringir, suspender, modificar o retirar» el acceso; Anexo 1: «los datos de origen Garmin están sujetos a requisitos de atribución»; cl. 11.2: conservar la marca del origen Garmin. **Consecuencia:** Forma debería mostrar «Datos de Garmin vía intervals.icu» donde use esos datos.
- **Qué pasa si se bloquea:** el flujo Garmin → intervals.icu → Forma deja de traer datos de Garmin. Mitigación: tener ya el camino B (Personal) o la exportación manual.
- Límites de la clave personal: 5000 peticiones/día, 2500/15 min, 10/s por IP [O].

### 2.4 Bibliotecas no oficiales
| Biblioteca | Estado | Datos | Riesgo |
|---|---|---|---|
| [cyberjunky/python-garminconnect](https://github.com/cyberjunky/python-garminconnect) | MIT, 3,3k estrellas; desde 0.3.0 ya no usa garth; SSO móvil + tokens locales; MFA [O/resumen] | `get_hrv_data`, `get_sleep_data`, `get_rhr_day`, `get_body_battery`, `get_spo2_data`, `get_max_metrics` (VO2max) [O] | Imita la app móvil: **términos de Garmin sobre acceso automatizado sin verificar** [?]; riesgo de bloqueo de cuenta/IP; reportes de 429/Cloudflare en 2026 (comentarios de usuarios) [T] |
| [matin/garth](https://github.com/matin/garth) | **Obsoleta, sin mantenimiento** desde 2026-03-27: «Garmin cambió el flujo de autenticación» [O] | — | No usar |

**Recomendación:** no basar Forma en estas bibliotecas (credenciales de Garmin en servidor + posible violación de términos + fragilidad). Solo como herramienta personal fuera del producto, bajo responsabilidad del propietario.

### 2.5 Garmin → Apple Salud / Health Connect como puente
Qué escribe Garmin Connect en Apple Salud y Health Connect: **no verificado** (soporte de Garmin devolvió 403) [?]. Dato de tercero ya citado en v1: Garmin **no** escribe VO2max en Apple Salud [T: IntervalCoach]. Por tanto el puente da, como mucho, sueño, FC, pasos y peso, y **no** sustituye al camino directo.

### 2.6 Métricas por camino (Garmin)
| Métrica | intervals.icu | Developer Personal | Export manual | Bibliotecas | Puente Apple/HC |
|---|---|---|---|---|---|
| Sueño | sí (`sleepSecs`, `sleepScore`) | probable [?] | [?] | sí | probable [?] |
| VFC | sí (`hrv`, `hrvSDNN`) | [?] | [?] | sí | [?] |
| FC reposo | sí (`restingHR`) | [?] | [?] | sí | [?] |
| Body Battery | no en el esquema | [?] | [?] | sí | no |
| VO2max | sí (`vo2max`) | [?] | [?] | sí | **no** [T] |
| SpO2 | sí (`spO2`) | [?] | [?] | sí | [?] |
| Pasos | sí (`steps`) | probable [?] | [?] | sí | probable |

## 3. Apple Salud

### 3.1 Importador de `export.xml` en el navegador (0 €, sin cuenta Apple de pago)
- Apple documenta «Exportar todos los datos de Salud» (Salud → perfil) y lo llama «formato XML» [O: [soporte](https://support.apple.com/guide/iphone/share-your-health-data-iph5ede58c3d/ios)]. Nombre exacto del fichero (`export.xml` dentro de `export.zip`), tipos y tamaños reales: **no verificados en oficial** [?]; conviene medirlo con el export del propietario antes de diseñar.
- Herramientas existentes: [healthkit-to-sqlite](https://github.com/dogsheep/healthkit-to-sqlite) (Apache-2.0) y [applehealthdata](https://github.com/tdda/applehealthdata) (MIT) convierten ese export; sin notas de tamaño [O].
- **Diseño propuesto:** leer el `.zip` en el navegador con lectura en streaming (no cargar el XML entero en memoria), filtrar solo 8 tipos (`HRV`, `RestingHeartRate`, `SleepAnalysis`, `BodyMass`, `VO2Max`, `OxygenSaturation`, `StepCount`; nombres exactos a confirmar [?]), agregar por día y subir a `wellness_data`. Ficheros de varios años pueden ser de cientos de MB o más [T, sin medir].
- **Pro:** gratis, sin revisión de Apple, sin app nativa. **Contra:** manual (cada vez que se quiera actualizar), pesado en móvil.

### 3.2 Atajos de iOS (Shortcuts) hacia una Edge Function propia
- La guía de Atajos incluye «Usar APIs web», «Obtener valor de diccionario» y «Automatizaciones» [O: [índice](https://support.apple.com/guide/shortcuts/welcome/ios)], pero **no se verificaron** las acciones concretas «Buscar muestras de Salud» y «Obtener contenido de URL» ni los disparadores horarios [?].
- Idea: automatización diaria que lea las muestras del día y haga POST a una Edge Function con un token personal. Sin código nativo ni cuenta de pago. **Riesgos:** las automatizaciones de iOS no siempre se ejecutan sin confirmación [?], y hay que guardar el token en el atajo. Es un experimento de bajo coste, no una base fiable.

### 3.3 Apps puente gratuitas
- **IntervalsWellnessSync** (hilo en el foro de intervals.icu, mar–abr 2026): **gratis en TestFlight (beta)**; flujo Apple Watch → HealthKit → app → API de intervals.icu por OAuth; datos: sueño (duración y puntuación), VFC, FC reposo, peso, SpO2, ciclo; los datos van «directamente del dispositivo» a intervals.icu según su autor [O/declaración no verificada]. Sincronización en segundo plano inestable (cambió a notificaciones silenciosas en abril) [O]. **Dependencia de un proyecto individual en beta.**
- HealthFit, Health Sync, Health Auto Export: **no verificados** [?] (redirecciones y bloqueos).
- **Valor para Forma:** Apple Salud → intervals.icu → Forma **sin tocar Forma**. El esquema de `wellness` de intervals.icu ya contiene todas las métricas [O]: `restingHR`, `hrv`, `hrvSDNN`, `sleepSecs`, `sleepScore`, `sleepQuality`, `spO2`, `weight`, `vo2max`, `steps`, `readiness`, `respiration`, `bodyFat`, `avgSleepingHR`, `floorsClimbed`, `bloodGlucose` ([OpenAPI](https://intervals.icu/api/v1/docs)). Endpoints: `GET /api/v1/athlete/{id}/wellness/{date}`, `PUT /wellness/{date}`, `PUT /wellness-bulk` y `POST /wellness` (CSV) [O].

### 3.4 App nativa con cuenta gratuita de Xcode vs 99 USD/año
| | Cuenta gratuita («Personal Team») | Developer Program (99 USD/año) |
|---|---|---|
| Instalar en tu iPhone desde Xcode | Sí | Sí |
| Caducidad | **7 días**: hay que volver a firmar [O] | 1 año (TestFlight 90 días) [T] |
| Límites | 3 dispositivos, 3 apps por dispositivo, 10 App IDs [O] | amplios |
| App Store / TestFlight | **No** («no pueden distribuir apps») [O] | Sí |
| HealthKit | **Capacidad no legible en la tabla oficial [?]** | Sí |
- Re-firmado automático con AltStore/SideStore (gratuito, código abierto; 7 días y límites [?]).
- **Conclusión:** una app personal con HealthKit y cuenta gratuita es técnicamente posible solo si HealthKit está permitido en cuenta gratuita [?] y obliga a reinstalar cada semana. Aceptable como experimento de un único atleta; no como producto.
- **Plugin:** [@capgo/capacitor-health 9.0.0](https://registry.npmjs.org/@capgo/capacitor-health/latest) (MPL-2.0) [O]: iOS y Android; tipos: pasos, FC, peso, sueño, SpO2, FC reposo, VFC (unidad ms; **no indica si es SDNN**), VO2max, entre otros; exige Capacitor 9, Node 24+, iOS 16+, Android minSdk 26; textos `NSHealthShareUsageDescription` obligatorios y a redactar [O: README].

## 4. Google (Fitbit / Pixel / Health Connect)

### 4.1 Google Health API
Fuente: [developers.google.com/health](https://developers.google.com/health) y subpáginas `.md.txt` [O].
- «La siguiente generación de la Fitbit Web API»; fuentes: Fitbit, Pixel Watch «y otros dispositivos y apps de terceros» [O].
- **Acceso:** proyecto de Google Cloud + API activada + cliente OAuth 2.0; **sin sandbox**; usar proyectos distintos para pruebas y producción [O].
- **Modo pruebas:** hasta **100 usuarios** (también en producción sin revisión; más requiere «revisión de seguridad de terceros»); usuarios de prueba por correo; **refresh token caduca a los 7 días** [O]. En producción, normalmente no caduca salvo 6 meses de inactividad [O].
- **Coste, cuotas de peticiones, términos de almacenamiento, clasificación sensible/restringida de scopes: no verificados** [?]. Solo consta el límite de concesiones OAuth: 10 000 altas/reautenticaciones por 24 h [O].
- **Datos:** sueño, VFC diaria y por intervalos, FC reposo diaria, SpO2 diaria, VO2max diario, pasos, ejercicio [O]. Peso: según el resumen, solo básculas Fitbit Aria [?/T]. **Readiness: no visto.**
- Requisito: el usuario debe haber vinculado su cuenta a la app Google Health (`ACCOUNT_NOT_LINKED`) [O]. Fitbit **no** habla con apps de terceros: pasa por la app Google Health [O].
- **¿Expone Health Connect desde la nube?** **No consta** [?]. Google indica que los datos de otras apps conectadas a Health Connect que se sincronizan con la app Google Health «se guardan en tu cuenta» [O: [ayuda](https://support.google.com/googlehealth/answer/14506680)], lo que sugiere que podrían llegar, sin confirmarlo ni con qué atribución. **Una prueba con una cuenta real lo resolvería.** Garmin → Health Connect → app Google Health: no verificado [?].
- **Fitbit Web API legacy:** apagada el 30-oct-2026 [O, v1]; la guía de migración no da fecha [O].
- **Veredicto gratis:** **con condiciones.** Sirve solo si el propietario tiene Fitbit/Pixel Watch, o si se comprueba que los datos de Health Connect aparecen en la API. En modo pruebas, hay que reautenticar cada 7 días.

### 4.2 Health Connect (Android, nativo)
- Almacén **en el teléfono**; sin acceso web ni nube [O]. Permisos por tipo: `READ_SLEEP`, `READ_HEART_RATE_VARIABILITY`, `READ_RESTING_HEART_RATE`, `READ_OXYGEN_SATURATION`, `READ_VO2_MAX`, `READ_WEIGHT`, `READ_STEPS` [O]; **no hay tipo de «readiness»** [O/no visto].
- Historial: 30 días antes de conceder el primer permiso; `READ_HEALTH_DATA_HISTORY` lo amplía [O]. Lectura en segundo plano: `READ_HEALTH_DATA_IN_BACKGROUND` [O].
- **Play Store:** cuota única de **25 USD** [O]; los permisos de salud pasan revisión, requieren política de privacidad y declaración de uso; **prohíbe acceder a datos de salud con «apps sin interfaz» (headless)** [O: [política](https://support.google.com/googleplay/android-developer/answer/12991134)].
- **APK propio sin Play (sideload):** no verificado [?]. Android permite instalar APK propios sin coste; falta confirmar que Health Connect conceda permisos a una app no publicada.
- Exportación: «Exporta una copia de tus datos de Google Health» vía descarga de datos de Google [O: [ayuda](https://support.google.com/fitbit/answer/14236615)]; si incluye datos de Health Connect: [?].

## 5. Tabla por servicio

| Servicio / camino | Gratis | Datos | Esfuerzo | Riesgo de términos | Automático |
|---|---|---|---|---|---|
| Garmin vía intervals.icu | **Sí** | las 8 (readiness depende del origen) | ya hecho (S para completar) | Medio: Garmin puede forzar su bloqueo; atribución obligatoria | Sí |
| Garmin Developer **Personal** | **Condicional** (tarifa/aprobación [?]) | Health JSON + Activity [?] | M (Edge Function, tokens) | Bajo-medio (uso personal) | Sí (pull) |
| Garmin export RGPD | Sí | [?] | M (parser) | Bajo | Manual |
| Bibliotecas no oficiales | Sí | casi todo | M | **Alto** (términos, cuenta) | Sí, frágil |
| Garmin → Apple/Health Connect | Sí | parcial, sin VO2max | M | Bajo | Sí, con nativo |
| Google Health API (modo pruebas) | **Condicional** (dispositivo Fitbit/Pixel o prueba con HC) | sueño, VFC, FC rep., SpO2, VO2max, pasos [O] | M | Medio ([?] términos) | Sí; token 7 d |
| Health Connect nativo (Capacitor) | Sí + 25 USD Play si se publica | las 7 sin readiness | L | Medio (declaración Play) | Sí |
| Apple `export.xml` en navegador | **Sí** | 7 (sin readiness) | M | Bajo | Manual |
| Atajos de iOS → Edge Function | **Sí** | lo que el atajo lea | S–M | Bajo | Semiautomático, frágil |
| IntervalsWellnessSync → intervals.icu | **Sí** (beta) | 6–7 | S (nada en Forma) | Medio: proyecto individual | Sí, intermitente |
| App nativa HealthKit, cuenta gratuita | Sí [?] | las 7 | L | Bajo | Sí, re-firmar cada 7 d |
| App nativa HealthKit, 99 USD/año | No | las 7 | L | Medio (App Review) | Sí |

## 6. Combinaciones recomendadas

**Coste 0 (recomendada de partida)**
1. **Garmin:** intervals.icu como hoy + **probar el nivel Personal** de Garmin con la cuenta del propietario (abrir ajustes y `/personal/`). Si es gratis y sin aprobación, añadir una Edge Function de lectura **como respaldo** del bloqueo de intervals.icu. Mostrar «Datos de Garmin vía intervals.icu».
2. **Apple Salud:** **importador de `export.xml`** en el navegador (cuando se necesite) y, opcional, IntervalsWellnessSync si el propietario tiene Apple Watch. Sin app nativa.
3. **Google:** **no hacer nada hasta saber si hay dispositivo Fitbit/Pixel Watch o si Health Connect llega a la API.** Prueba de 15 minutos: cuenta Google real + app Google Health, con Garmin Connect enlazado a Health Connect, y ver qué devuelve la Google Health API (en modo pruebas, solo lectura, con el propietario).

**Coste mínimo (≈ 99 USD/año + 25 USD únicos)** — lo que habilita automatización completa de Apple y Android a la vez.
- B10 con Capacitor + `@capgo/capacitor-health` (HealthKit y Health Connect), cuenta Apple 99 USD/año y Play 25 USD únicos.
- Solo vale la pena si el propietario decide publicar una app. Con **un solo atleta** y Garmin como dispositivo principal, **no es necesario** para B9.

## 7. Qué desbloquea para B10
- Si B10 incluye Capacitor, **HealthKit + Health Connect** pasan a ser lectura nativa gratis para el usuario; coste de entrada: 99 USD/año (Apple) y 25 USD (Play).
- Si B10 se queda en marca y PWA, B9 se cubre con: intervals.icu + (Garmin Personal) + importador de `export.xml` + (Google solo con prueba).
- La cuenta gratuita de Xcode sirve para **probar** el plugin en el iPhone del propietario antes de pagar nada, con la reinstalación semanal.

## 8. Decisiones para el propietario

| Id | Decisión | Opciones | Recomendación |
|---|---|---|---|
| D-B9-7 | ¿Abrir ya tu cuenta en el programa **Garmin Personal** y decirme qué ves? (condiciones, tarifa, métricas) | Sí / No | **Sí**: 10 minutos, resuelve el mayor hueco [?] |
| D-B9-8 | ¿Dispositivo Apple Watch/iPhone? ¿Fitbit o Pixel Watch? ¿Android? | Datos | Necesario para priorizar Apple/Google |
| D-B9-9 | ¿Mostrar «Datos de Garmin vía intervals.icu» (atribución)? | Sí / No | **Sí**, lo piden los términos de intervals.icu (31-dic-2026) |
| D-B9-10 | Apple Salud: ¿importador `export.xml` o IntervalsWellnessSync (beta)? | Importador / Puente / Ambos | **Importador** (sin dependencias); puente si hay Apple Watch |
| D-B9-11 | Google: ¿hacer la prueba de 15 min con la Google Health API? | Sí / No | **Sí**, antes de gastar nada |
| D-B9-12 | ¿Pagar 99 + 25 USD para app nativa (B10)? | Sí / No / Más tarde | **Más tarde**: decidir tras D-B9-7 y D-B9-11 |
| D-B9-13 | Bibliotecas no oficiales de Garmin | Usar / No usar | **No usar** en Forma |

## 9. Límites del informe
Siguen sin verificar en fuente oficial: nivel Garmin Personal (tarifa, aprobación, métricas, retención), exportación RGPD de Garmin y su contenido, lo que Garmin Connect escribe en Apple Salud/Health Connect, términos de Garmin sobre acceso automatizado, términos/cuotas de la Google Health API y la clasificación de sus scopes, acceso de la API a datos de Health Connect, sideload con Health Connect, HealthKit en cuenta gratuita de Apple, tamaños reales de `export.xml` y acciones de Atajos. Sin llamadas autenticadas ni a producción; no se usó ninguna credencial.
