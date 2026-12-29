# Plan — iOS fase 2

1. `platform.js` + `stravaApp.js` (funciones puras) con pruebas.
2. `StravaConnect` (Browser.open + state), `StravaCallback` (reenvío a `forma://`), `NativeLinkHandler` (appUrlOpen) montado en `App.jsx`.
3. `Info.plist`: esquema `forma`. CORS: `capacitor://localhost` en las Edge Functions.
4. `npm run verify`, CHANGELOG, PR a develop.
5. Después (con aprobación): release a `main`, despliegue de funciones (usuario) y prueba manual del usuario.
