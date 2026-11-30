# Plan — `ci/e2e-mas-rapido`

Spec: [spec.md](spec.md). Un solo PR a `develop`, sin mergear.

## Pasos
1. **`playwright.config.js`**: con `CI` o `E2E_PREVIEW`, `webServer` = `vite build --outDir dist-e2e` +
   `vite preview` en el mismo puerto; `serviceWorkers: 'block'`. Añadir `dist-e2e` a `.gitignore` y a
   los ignorados de `eslint.config.js`.
2. **`src/components/activity/detail/RouteSync.jsx`**: pasar `className="route-segment"` como propiedad de
   `Polyline` (fuera de `pathOptions`). Confirmar la causa con la prueba que hoy falla en la build.
3. **`.github/workflows/ci.yml`**: job `e2e-shard` (matriz `[1, 2]`, mismo contenedor) y job `e2e` que
   resume el resultado. La comprobación de la versión de la imagen sigue valiendo.
4. **Verificar**: `npm run verify`; una vuelta con `E2E_PREVIEW=1` de las pruebas afectadas.
5. **Medir en CI**: abrir el PR y relanzar hasta tener 3 ejecuciones; tabla antes/después en el PR.
6. **Registrar**: `AGENTS.md` §8 bis, `CHANGELOG.md`, `MEMORY.md`.

## Estimación (job más lento)
~25 s contenedor + ~15 s preparación + ~10 s build + 60–110 s de pruebas ≈ **2–2,7 min**, más unos
segundos del job resumen. Es una estimación; se confirma en el paso 5.

## Coordinación con B6
- No se tocan `e2e/*.spec.js` ni `e2e/support/mockApp.js`.
- Si al medir aparece una prueba inestable en la build, se avisa antes de tocarla.
- Las pruebas nuevas de B6 correrán contra la build en CI; para reproducir: `E2E_PREVIEW=1`.
- Posibles conflictos menores en `CHANGELOG.md`, `MEMORY.md` y `AGENTS.md`.

## Riesgos
- Otra diferencia desarrollo/build en pruebas aún no escritas: se reproduce con `E2E_PREVIEW=1`.
- Dos jobs de E2E ocupan más runners a la vez (límite del plan gratuito: 20): con varios PR habrá algo de cola.
