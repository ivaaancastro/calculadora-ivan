# Spec — E2E del CI sin contenedor

Estado: **aprobada** (2026-12-14). Rama: `ci/e2e-sin-contenedor`.

## Problema
El 2026-12-14, cuatro jobs `e2e-shard` se colgaron en `Initialize containers` hasta agotar los 10 minutos.
La descarga de `mcr.microsoft.com/playwright:v1.61.1-noble` empieza y no termina (quedan capas sin completar).
Una descarga sana tarda 20–30 s. Cada cuelgue obliga a relanzar el job y rompe el objetivo de < 5 min.

## Causa de usar la imagen
Daba capturas de referencia reproducibles. Ya no hay comparaciones visuales (AGENTS §8 bis), así que no hace falta.
Los dos proyectos de Playwright (`desktop`, `mobile`) usan solo Chromium.

## Requisitos
- RF-1: `e2e-shard` corre en `ubuntu-latest`, sin `container:`.
- RF-2: Chromium se instala con `npx playwright install --with-deps chromium` (la versión sale de `package.json`).
- RF-3: ese paso tiene un límite de tiempo y un reintento; un atasco falla en minutos, no en 10.
- RF-4: se elimina del job `check` la comprobación de versión de la imagen.
- RF-5: se mantienen los 2 shards, el job resumen `e2e` y el informe en caso de fallo.

- RF-6: la fuente sustituta de las pruebas se fija en `.github/fonts.conf` (las pruebas bloquean Google Fonts).

## Aceptación
- CI de la PR en verde con el mismo número de pruebas que antes.
- Duración total < 4 min en tres ejecuciones seguidas; se anotan los tiempos en la PR.

## Fuera de alcance
Cambiar pruebas, número de shards o código de la app.

## Riesgos
- La instalación también descarga de la red (CDN de Playwright y apt): por eso el límite y el reintento.
- Puede ser algo más lenta que una descarga sana de la imagen; se mide en la PR.
- Las fuentes del runner difieren de las de la imagen: una prueba de maquetación podría cambiar de resultado.
