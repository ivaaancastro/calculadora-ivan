# Plan — B9 v2: Garmin, Google y Apple Salud gratis

Deriva de `spec.md` v2 y del plan de v1. **Sin `tasks.md` ni código** hasta decidir (spec §8).

## Entregable
- `spec.md`: informe v2 con fuentes (2026-12-10), tabla por servicio, combinaciones de coste 0 y mínimo y decisiones D-B9-7…13.

## Comprobaciones previas (las hace el propietario o una sesión con su cuenta, no esta rama)
1. Garmin Connect → Ajustes → clave personal: ¿existe? ¿qué condiciones, tarifa y métricas muestra el nivel Personal?
2. Prueba de la Google Health API (solo lectura, modo pruebas) con Garmin → Health Connect → app Google Health.
3. Medir el tamaño real de `export.xml` del iPhone del propietario y sus tipos.
4. Confirmar si HealthKit funciona con cuenta gratuita de Xcode (Capabilities).

## Ramas futuras (cada una con su spec, tras decidir)
| Orden | Rama | Contenido | Esfuerzo |
|---|---|---|---|
| 1 | `feat/b9-atribucion-garmin` | Texto «Datos de Garmin vía intervals.icu» en Salud (términos de intervals.icu, 2026-12-31) | S |
| 2 | `feat/b9-importar-apple-salud` | Importador de `export.xml` en streaming → `wellness_data` | M |
| 3 | `feat/b9-garmin-personal` | Edge Function de lectura con clave personal (tokens en tabla con RLS cerrada, patrón `strava-token`), solo si D-B9-7 es favorable | M |
| 4 | `spike/b9-google-health` | Prueba de la API con el propietario; solo continúa si hay datos | S |
| 5 | `feat/b10-capacitor-salud` | HealthKit + Health Connect nativo (con B10) | L |

## Reglas
- Un solo origen: `wellness_data` + `useWellnessQuery`.
- Ningún secreto en el repositorio; interruptor `VITE_*_ENABLED` por integración.
- No usar bibliotecas no oficiales de Garmin dentro de Forma.

## Verificación de esta rama
`git diff --stat` solo debe mostrar `docs/branches/docs/b9-salud-investigacion-2/*`.
