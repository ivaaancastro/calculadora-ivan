# Plan — App de iOS con Capacitor

Estado: pendiente de aprobación de la spec. Carril de verificación: `npm run verify` (+ Simulador).

## Fase 1 — Proyecto nativo en el Simulador (yo)
1. Instalar Capacitor, `cap init`, `cap add ios` (Swift Package Manager si la documentación de la versión instalada lo recomienda).
2. `isNativeApp()` y desactivar el service worker en nativo.
3. Scripts `ios:sync` y `ios:open`; `.gitignore` de artefactos de build de `ios/`.
4. Compilar y lanzar en el Simulador; revisar zonas seguras, barra de estado y teclado.
Entrega: PR 1 a `develop` (sin cambios de comportamiento en la web).

## Fase 2 — Login y Strava de vuelta a la app (yo)
1. Esquema `forma://` en `Info.plist`.
2. `StravaConnect` con `Browser.open` + `appUrlOpen`; reenvío desde `StravaCallback` en la web.
3. Revisar CORS de las Edge Functions para `capacitor://localhost`.
4. Pruebas unitarias del enlace de vuelta.
Entrega: PR 2. Para desplegar el reenvío de la web hace falta release a `main` (con tu aprobación).

## Fase 3 — En tu iPhone (tú + yo)
Tú: Apple ID en Xcode, modo desarrollador en el iPhone, cable o Wi-Fi, confiar en el perfil.
Yo: guía paso a paso, ajuste del identificador y firma, y lista de comprobaciones.

## Fase 4 — Pulido nativo (después, a decidir)
HealthKit (sueño y VFC), háptica, icono y pantalla de arranque. Cada uno con su spec.

## Qué necesito de ti
- Confirmar el identificador `com.ivancastro.forma`.
- En la fase 2, probar el login de Strava con tu cuenta.
- En la fase 3, los pasos con tu Apple ID y tu iPhone.
