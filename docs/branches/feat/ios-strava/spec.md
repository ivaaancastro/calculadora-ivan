# Spec — iOS fase 2: Strava de vuelta a la app

## Identificación
- **ID:** spec-ios-strava
- **Estado:** en curso (aprobada con la spec padre `docs/branches/feat/ios-capacitor/spec.md`, RF-4 y RF-5; aprobada 2026-12-29)
- **Carril:** `fast` + Simulador

## Objetivo
Que conectar Strava desde la app de iOS abra el navegador del sistema y, al autorizar, vuelva a la app y termine la conexión. Antes de esto, `window.location.href` sacaba al usuario de la app y no había forma de volver.

## Decisiones
- Strava solo admite un `redirect_uri` registrado: la web de producción `/strava-callback`. No se añade otro.
- La app marca la autorización con `state=forma-app`. La web, al recibirlo, reenvía `code`/`error` a `forma://strava-callback` y muestra un botón «Abrir Forma» de respaldo.
- La app captura `forma://` con `appUrlOpen`, cierra el navegador (`Browser.close`) y canjea el código con la Edge Function `strava-token` (igual que en la web). El secreto de Strava sigue solo en el servidor.
- Las Edge Functions aceptan el origen `capacitor://localhost` (CORS).

## Requisitos
- RF-1: `isNativeApp()` (`src/utils/platform.js`).
- RF-2: `StravaConnect` en iOS abre Strava con `Browser.open` y `state=forma-app`; en web no cambia.
- RF-3: `StravaCallback` con `state=forma-app` redirige a `forma://strava-callback?code=…|error=…`; sin ese `state`, no cambia.
- RF-4: `NativeLinkHandler` (solo iOS) escucha `appUrlOpen`, valida la URL y canjea el código.
- RF-5: `Info.plist` registra el esquema `forma`.
- RF-6: CORS de `_shared/http.ts`, `strava-token` e `intervals-proxy` acepta `capacitor://localhost`.

## Criterios de aceptación
- Pruebas unitarias de `stravaApp` y `isNativeApp`. `npm run verify` en verde.
- La web (sin `state`) se comporta igual que antes.
- Manual (usuario, en el Simulador o el iPhone): conectar Strava y volver a la app con la conexión hecha.

## Despliegue y riesgos
- La parte web (`StravaCallback`) necesita release a `main` (solo con aprobación explícita) y las Edge Functions necesitan `supabase functions deploy strava-token strava-proxy strava-disconnect intervals-proxy` (lo ejecuta el usuario).
- El build nativo necesita `VITE_STRAVA_CLIENT_ID` y `VITE_STRAVA_REDIRECT_URI` (público, la URL de producción) en `.env`; nunca el secreto.
- Riesgo: el navegador del sistema puede bloquear el salto automático a `forma://`; el botón «Abrir Forma» lo cubre.

## Fuera de alcance
Login con Google/Apple, Universal Links, HealthKit.
