# Plan · B8a-P4

1. Tests primero (`useActivityStreamsQuery`, `useActivityStreams`): select con rutas JSON, parcial marcado, completo no degradado.
2. `useActivityStreamsQuery.ts`: select por ruta JSON, `toPartialStreams`, `WeakSet` + `isPartialStreams`.
3. `useActivityStreams.js`: parcial = no cargado → `fetchStreams`.
4. `npm run verify`; E2E de detalle y dashboard con `--e2e`.
5. Revisión visual en el navegador integrado (390/1440, claro/oscuro): detalle con mapa y vueltas.
6. Medir bytes reales de arranque (red) antes/después; anotarlo en el PR.
7. CHANGELOG.md, MEMORY.md, `tasks.md` marcado; commits convencionales; PR a develop (sin mergear).
