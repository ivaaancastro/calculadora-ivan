# Tareas — fix/intervals-auto-sync

Aprobado por el usuario el 2026-11-28 (D1: hotfix desde `main`; D2: un reintento por apertura).

- [x] Reproducir el fallo con `e2e/intervals-sync.spec.js`
- [x] `useIntervalsAutoSync.js`: guarda de módulo y dependencias estables
- [x] `useIntervalsSync.js`: error del `update` de `intervals_last_synced`
- [x] Actualizar con `origin/develop` y verificar (`npm run verify` y E2E)
- [x] `CHANGELOG.md` y `MEMORY.md`
- [x] PR a `develop` (#181, sin merge)
- [ ] Tras confirmar el merge: `hotfix/intervals-auto-sync` desde `origin/main` y PR a `main` (sin merge)
