# Plan — fix/intervals-auto-sync

Rama desde `origin/develop`. Una sola sesión.

## Pasos (tras aprobación → `tasks.md`)
1. `useIntervalsAutoSync.js`: guarda de módulo (clave: día + Athlete ID + API Key, solo en memoria), marcada antes
   de sincronizar; dependencias estables; `refetch` solo con éxito; quitar el indicador siempre (`finally`).
2. `useIntervalsSync.js`: lanzar el error del `update` de `intervals_last_synced`.
3. Verificar: `npm run verify` y `npm run verify -- --e2e intervals-sync` (`E2E_PORT=5285`).
4. Actualizar con `develop`, registrar en `CHANGELOG.md` y `MEMORY.md`, PR a `develop`. Sin merge.

## Llevarlo a producción (D1)
`main` está en la release #165; `develop` lleva 13 commits más (B1 cálculos, B5 popovers, tema, docs). Los dos
hooks del fix son iguales en ambas ramas.

| Opción | Qué implica | Riesgo |
|--------|-------------|--------|
| **A · Hotfix (recomendada)** | Rama `hotfix/intervals-auto-sync` desde `origin/main`, `cherry-pick` del fix y su E2E, PR a `main` con CI. | Bajo: solo cambian dos hooks. Excepción a «las ramas salen de `develop`»: requiere tu visto bueno. |
| B · Release `develop` → `main` | PR de release con todo lo de `develop`. | Publica de paso cambios de cálculos, tema y popovers, que pedirían su propia revisión. |

Orden en la opción A: primero el PR a `develop`; con él aprobado, el PR del hotfix a `main`. **El merge a `main`
(despliega en Vercel) lo autorizas o lo haces tú**; el agente no lo mergea ni hace push a `main`. El mismo cambio
quedará en las dos ramas, así que la próxima release no debería tener conflictos en el código (puede haberlos en
`CHANGELOG.md`).

Tras desplegar: abrir la app y comprobar que carga y aparece como mucho un aviso de Intervals (lo hace el usuario;
ninguna sesión sincroniza contra datos reales).
