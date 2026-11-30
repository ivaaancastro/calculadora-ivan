# Tareas — `ci/e2e-mas-rapido`

Spec y plan aprobados el 2026-11-30 (D1–D3: A).

- [x] `playwright.config.js`: build + `vite preview` con `CI` o `E2E_PREVIEW`; service workers bloqueados
- [x] `dist-e2e` ignorado por git y eslint
- [x] `RouteSync.jsx`: `className` como propiedad de `Polyline`
- [x] `ci.yml`: `e2e-shard` (2) y job `e2e` resumen
- [x] `npm run verify` y E2E con `E2E_PREVIEW=1`
- [x] `AGENTS.md` §8 bis, `CHANGELOG.md`, `MEMORY.md`
- [ ] PR a `develop` (sin mergear)
- [ ] 3 ejecuciones en CI y tabla antes/después en el PR

## Verificación local
`npm run verify` en verde. `detail-charts`, `detail-map` e `intervals-sync` pasan con `E2E_PREVIEW=1` (incluida la
prueba que fallaba) y los dos primeros en desarrollo. Reparto: 124 + 124 = 248.
