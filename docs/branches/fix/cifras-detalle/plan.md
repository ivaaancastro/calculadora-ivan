# Plan

1. Prueba E2E que falle con el código actual (margen, radio del separador y recorte).
2. Mover separador y márgenes a un contenedor por cifra en `DetailHero.jsx`; ajustar el tamaño fluido en móvil.
3. `npm run verify` y ese E2E en local.
4. Revisión en navegador a 390 y 1440 px, claro y oscuro, antes y después.
5. CHANGELOG y MEMORY; PR a `develop`; revisar diff y CI y mergear.
6. Actualizar la rama de versión (#213) con `develop`. `main` solo con aprobación explícita.
