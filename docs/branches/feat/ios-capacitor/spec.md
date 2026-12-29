# Spec — App de iOS con Capacitor (solo para el iPhone del usuario)

## Identificación
- **ID:** `spec-ios-capacitor`
- **Autor:** Claude (PM técnico)
- **Fecha:** 2026-12-29
- **Estado:** en curso (aprobada por el usuario el 2026-12-29: «Aprobado, corrige y empieza la fase 1»)
- **Carril de verificación:** `fast` (`npm run verify`) + prueba manual en el Simulador de iOS

## Objetivo
Tener Forma como app nativa en el iPhone del usuario, reutilizando la web actual (React + Vite) dentro de Capacitor. Sin App Store por ahora.

## Decisiones
- **Capacitor**, no reescritura ni React Native. Un solo código para web y iOS.
- **La web va empaquetada dentro de la app** (`webDir: dist`), no se carga desde Vercel con `server.url` (la documentación de Capacitor lo desaconseja en producción). Así la app abre sin red y no depende de un despliegue.
- **Firma con Apple ID gratuito**. La app instalada caduca a los 7 días y se reinstala desde Xcode. Si más adelante se quiere TestFlight o App Store, hará falta Apple Developer Program (de pago).
- **Esquema propio** (`forma://`) para volver a la app tras el login externo. Los enlaces universales necesitan Associated Domains, que exige cuenta de pago: quedan para la fase App Store.
- Identificador de la app: `com.ivancastro.forma` (a confirmar por el usuario).

## Requisitos
- RF-1: la app abre en el Simulador y en el iPhone con las mismas pantallas que la PWA.
- RF-2: login con correo y contraseña funciona dentro de la app.
- RF-3: conectar Strava abre su autorización y vuelve a la app con el código, que se canjea por la Edge Function `strava-token` como hasta ahora.
- RF-4: los correos de confirmación y de recuperar clave siguen apuntando a la web de producción (la app no los captura en esta fase).
- RF-5: dentro de la app no se registra el service worker de la PWA.
- RF-6: zonas seguras, barra de estado y teclado se comportan bien en iPhone.
- RF-7: la web de producción y su CI no cambian de comportamiento (< 5 min).

## Criterios de aceptación
- [ ] `npm run verify` en verde.
- [ ] App lanzada en el Simulador: Inicio, Rendimiento, Calendario, Salud y detalle de actividad, con captura.
- [ ] Login y conexión con Strava probados de punta a punta (el usuario aporta sus credenciales; yo no las manejo).
- [ ] Instalada en el iPhone del usuario (paso del usuario: Apple ID en Xcode y modo desarrollador).
- [ ] Sin secretos en el repo; `ios/` versionado sin datos de firma personales.

## Diseño técnico
- Dependencias: `@capacitor/core`, `@capacitor/app`, `@capacitor/browser`, `@capacitor/ios` y `@capacitor/cli` (dev).
- `capacitor.config.ts` con `appId`, `appName: 'Forma'`, `webDir: 'dist'`.
- `vite.config.js`: con `CAPACITOR_BUILD=1` (script `ios:sync`) no se añade VitePWA, así que la build nativa no trae service worker.
- `src/utils/platform.js`: `isNativeApp()` con `Capacitor.isNativePlatform()` (fase 2, donde se usa).
- `eslint.config.js`: se ignora `ios/` (contiene la web ya compilada).
- `StravaConnect.jsx`: en nativo, abre `Browser.open` y escucha `appUrlOpen` (`forma://strava-callback?code=…`); el `redirect_uri` registrado en Strava sigue siendo la web, que reenvía al esquema `forma://`.
- `StravaCallback.jsx`: en la web, si detecta que viene de la app, reenvía a `forma://strava-callback`.
- `ios/App/App/Info.plist`: `CFBundleURLTypes` con el esquema `forma`.
- Edge Functions con CORS: comprobar que aceptan el origen `capacitor://localhost`.
- Scripts: `npm run ios:sync` (build + `cap sync ios`) y `ios:open`.

## Despliegue
- Fase 1: solo `develop`; no cambia la web de producción.
- Fase 2: el reenvío de `StravaCallback.jsx` cambia la web, así que llegará a producción con una release `develop` → `main`, que solo se hace con la aprobación explícita del usuario.

## Riesgos
- El código de Strava viaja por un esquema propio. Es de un solo uso y el canje exige el secreto en servidor, pero otra app podría reclamar el esquema; riesgo aceptado para uso personal. Se cierra con enlaces universales en la fase App Store.
- Caducidad a los 7 días con Apple ID gratuito.
- Apple rechaza webs envueltas sin función nativa: solo importa si se publica (HealthKit sería esa función).

## Fuera de alcance
HealthKit, notificaciones, háptica, TestFlight, App Store, Android.

## Pruebas
Unitarias de `isNativeApp` y del manejo del enlace de vuelta; E2E existentes sin cambios; pruebas manuales en Simulador y iPhone.
