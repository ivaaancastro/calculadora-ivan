# Tareas — `ci/e2e-mas-rapido`

Spec y plan aprobados el 2026-11-30 (D1–D3: A).

- [x] `playwright.config.js`: build + `vite preview` con `CI` o `E2E_PREVIEW`; service workers bloqueados
- [x] `dist-e2e` ignorado por git y eslint
- [x] `RouteSync.jsx`: `className` como propiedad de `Polyline`
- [x] `ci.yml`: `e2e-shard` (2) y job `e2e` resumen
- [x] `npm run verify` y E2E con `E2E_PREVIEW=1`
- [x] `AGENTS.md` §8 bis, `CHANGELOG.md`, `MEMORY.md`
- [x] PR a `develop` (sin mergear): #204
- [x] 3 ejecuciones en CI y tabla antes/después en el PR

## Verificación local
`npm run verify` en verde. `detail-charts`, `detail-map` e `intervals-sync` pasan con `E2E_PREVIEW=1` (incluida la
prueba que fallaba) y los dos primeros en desarrollo. Reparto: 124 + 124 = 248.

## Medidas en el CI (commit 93c5601)
| Ejecución | Workflow | Shards | Playwright |
|-----------|----------|--------|------------|
| Antes (14, mediana / máx.) | 279 / 346 s | — (job e2e 276 / 340 s) | 230 / 303 s |
| PR | 142 s | 132 y 130 s | 83 y 92 s |
| Manual | 140 s | 121 y 120 s | 84 y 73 s |
| PR relanzado | 143 s | 119 y 131 s | 77 y 91 s |

124 + 124 = 248 pruebas en las tres (223 pasan, 25 omitidas, sin fallos ni inestables). El job `e2e` informa.
