# Spec — E2E con Inter

Estado: **aprobada** por el usuario (2026-12-28: «Sí, descárgala»).

## Problema
Los E2E bloqueaban Google Fonts y medían con la fuente del sistema, más estrecha que Inter. Así no vieron el corte de cifras a 360 px (#254): 90/87 px con Inter, 86/86 sin ella.

## Requisitos
- RF-1: los E2E usan Inter, sin salir a internet.
- RF-2: una prueba falla si Inter no se carga.
- RF-3: sin cambios en el CI (sigue < 5 min) ni en producción.

## Cambio
- `e2e/fixtures/fonts/inter-latin.woff2` (48 KB, subconjunto latino variable 300–900, licencia OFL). Origen: Google Fonts, `fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2`; cabecera `wOF2` y longitud declarada comprobadas.
- `e2e/support/mockApp.js`: responde el CSS de Google Fonts y el archivo desde el repositorio.
- `e2e/fonts.spec.js`: comprueba que la fuente queda en estado `loaded`.

## Verificación
Suite completa en local con Inter: 261 pasan, 29 omitidas (las de siempre por proyecto).
