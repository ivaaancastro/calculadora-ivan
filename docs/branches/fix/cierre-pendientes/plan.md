# Plan — fix/cierre-pendientes

Aprobado: D1 = A, D2 = A, D3 = A, D4 = B, D5 = B, D6 = A.

## Fase 1 — Gemini (`chore(config)`)
- `.env.example`, `src/main.jsx` (comentario y aviso), `playwright.config.js`.
- `README.md`, `docs/guides/como-contribuir.md`, `docs/api/servicios.md`, `docs/architecture/arquitectura.md`.
- Comprobación: `grep -ri gemini` sobre esos ficheros.

## Fase 2 — Etiquetas (`fix(rendimiento)`)
- `src/utils/fitnessStatsEngine.ts`: categorías (claves `category`); «Sprint» se queda; borrar `calculateDanielsPaces` y su tipo.
- `src/components/fitness/PowerProfileCard.jsx`: lista de categorías (mejor derivarla de `references` para no duplicarla).
- `src/components/dashboard/AdvancedAnalytics.jsx`: quitar el import sin uso.
- Test unitario: sin nombres en inglés y las categorías de la gráfica coinciden con las del motor.

## Fase 3 — Atribución (`fix(salud)`)
1. El propietario comprueba `icu_garmin_*` en su cuenta (no se leen ni imprimen claves). Mientras, el código solo nombra Garmin con `true` explícito; si el campo resulta no servir, volver a D1.
2. Consulta del perfil de atleta en caché (`src/hooks/queries/`), solo con credenciales de intervals.icu; lógica pura de «qué texto toca» en `src/utils/` (Garmin / solo intervals.icu / nada).
3. Componente de texto único (`components/common/`) en `HealthHeader`, la fila de VO₂max del dispositivo y la tarjeta de Perfil.
4. `e2e/support/mockApp.js` simula el perfil de atleta; un E2E de DOM en Salud.
- Tests unitarios: con y sin Garmin, demo, sin datos, error de la consulta.

## Fase 4 — Verificar y registrar
- `npm run verify`.
- Navegador integrado con datos simulados: Salud, Inicio, Perfil y Rendimiento a 320, 390 y 1440 px, claro y oscuro.
- `CHANGELOG.md`, `MEMORY.md`, PR a `develop` sin mergear.

## Puertos
Dev 5180 (o el libre que asigne la vista previa).
