# Plan — B10: marca (no se ejecuta hasta elegir dirección)

Un solo PR a `develop`. `tasks.md` se crea tras la aprobación.

1. **Fuente del símbolo:** SVG definitivo de la dirección elegida (cambio al implementar: el nombre queda como texto en Inter, sin trazados)
   y geometría única en `brandGeometry.js`.
2. **Estáticos (`public/`):** `favicon.svg`, PNG de 32 y 64, `apple-touch-icon` 180, `pwa-192`, `pwa-512`,
   `pwa-maskable-512`, `og-image.png`, `robots.txt`. Script reproducible a partir de `generar.mjs`.
   El favicon SVG debe usar la geometría que se lea a 16 px: en la lámina, el PNG de 16 es una variante
   ajustada a píxel y el navegador suele preferir el SVG.
3. **Configuración:** `vite.config.js` (icono maskable propio, colores, `includeAssets`) e `index.html`
   (`og:image`, ancho/alto/alt, `og:url`, `summary_large_image`). La `og:image` queda fuera del precache.
4. **Interfaz:** `common/BrandMark.jsx` (símbolo + nombre, con tokens) en `landing/Header.jsx`,
   `landing/Sections.jsx`, `landing/AuthModal.jsx` (si cabe) y `dashboard/Navbar.jsx` (D2, D3).
   Si D2 = (a), el menú del avatar se abre alineado a la derecha.
5. **Documentar:** apartado «Marca» en `docs/design/forma.md`; `CHANGELOG.md`, `MEMORY.md` y tablero.
6. **Verificar:** `npm run verify`, E2E de cabecera y portada, capturas antes/después.

**Riesgos:** el icono ya instalado en un móvil puede tardar en cambiar o exigir reinstalar la PWA
(sobre todo en iOS); las redes sociales guardan en caché la vista previa.
