# Plan — B9 Integraciones de salud (investigación)

Deriva de `spec.md` (informe) y `MEMORY.md`. Esta rama es solo documentación: **no hay `tasks.md` ni código** hasta que el propietario decida (§11 de la spec).

## Entregable de esta rama
- `spec.md`: informe con fuentes (consulta 2026-12-10), tabla comparativa, 3 rutas y decisiones D-B9-1…6.
- `plan.md`: este plan, con las ramas de implementación posibles.

## Ramas futuras (solo tras decisión; cada una con su spec)
| Orden | Rama | Ruta | Contenido | Esfuerzo |
|---|---|---|---|---|
| 1 | `feat/b9-wellness-intervals` | 1 | Leer el esquema real de wellness de intervals.icu, mapear campos que falten, aclarar el estado «datos simulados» en Salud | S |
| 2 | `feat/b9-importar-apple-salud` | 1 | Importador en navegador de `export.xml` (streaming, 8 tipos) → `wellness_data`; respaldo CSV | S–M |
| 3 | `fix/intervals-oauth` | 1 | Migrar de clave personal a OAuth de intervals.icu cuando haya usuarios ajenos (D-B9-3) | M |
| 4 | `feat/b10-capacitor-salud` | 2 | Con B10: Capacitor + plugin de HealthKit/Health Connect, política de privacidad, entitlement | L |
| 5 | `feat/b9-polar` / `feat/b9-withings` | 3 | Solo si hay usuarios de esos fabricantes; Edge Function con tokens en tabla con RLS cerrada (patrón `strava-token`) | M |

## Reglas para cualquier implementación
- Confirmar en fuente oficial lo marcado [T]/[?] en la spec §12 antes de escribir código.
- Tokens de terceros solo en tablas con RLS cerrada y Edge Functions (patrón de Strava); interruptor `VITE_*_ENABLED` por integración.
- Un único origen de verdad `wellness_data`; la lectura sigue siendo `useWellnessQuery`. No añadir otras consultas.
- No guardar datos de salud de WHOOP (términos). No usar datos de salud para marketing (App Review 5.1.3).

## Verificación de esta rama
- Solo documentos: `git diff --stat` debe mostrar únicamente `docs/branches/docs/b9-salud-investigacion/*`.
- Sin cambios en `docs/roadmap/`, `src/` ni secretos.
