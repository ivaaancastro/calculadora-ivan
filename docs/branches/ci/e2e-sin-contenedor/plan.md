# Plan — E2E del CI sin contenedor

1. `.github/workflows/ci.yml`: quitar `container:`; añadir la instalación de Chromium con `timeout 150` y un reintento.
2. `ci.yml`: quitar el paso que compara la versión de la imagen.
3. Actualizar `AGENTS.md` §8 bis o `README.md` si mencionan la imagen; `CHANGELOG.md` y `MEMORY.md`.
4. PR a `develop`; relanzar dos veces y anotar las tres duraciones.

Vuelta atrás: revertir la PR.

Alternativa descartada: conservar la imagen y hacer `docker pull` a mano con reintentos. Mantiene la descarga
grande y obliga a lanzar las pruebas con `docker run`.
