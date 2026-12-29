# Tareas — App de iOS con Capacitor

## Fase 1 — Proyecto nativo en el Simulador
- [x] Instalar `@capacitor/core`, `@capacitor/app`, `@capacitor/browser`, `@capacitor/ios` y `@capacitor/cli`.
- [x] `capacitor.config.ts` (`com.ivancastro.forma`, `Forma`, `dist`).
- [x] `npx cap add ios` y revisar qué se versiona (`.gitignore` de `ios/`).
- [x] El service worker no se incluye en la build nativa (`CAPACITOR_BUILD=1` omite VitePWA). `isNativeApp()` pasa a la fase 2, donde se usa.
- [x] Scripts `ios:sync` e `ios:open`.
- [x] Compilar y lanzar en el Simulador: portada y modal de login con teclado revisados. Las pantallas con sesión (Inicio, Rendimiento, Calendario, Salud, detalle) las revisa el usuario al iniciar sesión.
- [x] `npm run verify` en verde, CHANGELOG, PR a `develop`.
- Nota: arranque en frío en el Simulador de unos segundos con pantalla en blanco; a medir en el iPhone.

## Fase 2 — Login y Strava de vuelta a la app
- [ ] Pendiente de la fase 1.

## Fase 3 — En el iPhone
- [ ] Pendiente de la fase 2.
