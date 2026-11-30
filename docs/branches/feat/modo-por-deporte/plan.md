# B7 · Plan

Spec: `spec.md` de esta carpeta. `tasks.md` se crea solo tras la aprobación.

## Reparto: 3 PR a `develop`, en serie
Comparten archivos de Historial, Calendario y Rendimiento, así que no van en paralelo. Cada uno sale
de `develop` ya actualizado y lo revisa y mergea la sesión PM.

| PR | Rama | Contenido | Requisitos |
|----|------|-----------|------------|
| 1 | `feat/modo-por-deporte` | «Carga» en toda la app y detalle con «Más métricas» | RF-4, RF-6 |
| 2 | `feat/modo-por-deporte-rendimiento` | Clasificador único, detección y Rendimiento | RF-1, RF-2, RF-3 |
| 3 | `feat/modo-por-deporte-resumenes` | Tiempo y distancia por deporte; chips | RF-5 |

## Paso 0 (antes del PR 2, con D3 = A) — hecho el 2026-11-30, supuesto confirmado (spec §4.2)
Falta validar contra Supabase real la consulta de detección de RF-2 cuando esté escrita.

Comprobar que las salidas con vatios estimados no traen serie `watts`. El usuario ejecuta en Supabase
esta consulta de solo lectura y comparte los recuentos (sin datos personales):

```sql
select (streams_data is null) as sin_streams,
       coalesce(streams_data ? 'watts', false) as con_vatios,
       count(*)
from activities
where type in ('Ciclismo', 'Ride', 'VirtualRide', 'MountainBikeRide', 'GravelRide')
  and watts_avg > 0
group by 1, 2;
```

Solo es concluyente si tiene salidas hechas sin potenciómetro (`con_vatios = false`). Si el supuesto
falla, se vuelve a D3 antes de programar. De paso se valida la consulta de RF-2 contra Supabase real.

## PR 1 · Carga y detalle
1. Sustituir los textos del inventario (§4.4); «TSS» solo en los dos popovers.
2. Guarda: prueba que recorre los textos visibles y barrido E2E sin «TSS».
3. «Más métricas» en `activityMetricsBySport.js` y `DetailHero.jsx`; D4 y D5.
4. Actualizar pruebas que esperan «TSS».

## PR 2 · Detección y Rendimiento
1. `detectSportType` sobre `sportOf`, con pruebas de la tabla de §4.1.
2. `sportPresence.js` y `useSportPresence.js` (pruebas primero).
3. Pestañas, redirección, tarjetas según D1 y umbrales.
4. Perfiles simulados en `mockApp.js` (sin cambiar el perfil por defecto) y E2E.

## PR 3 · Resúmenes
1. `summarizeBySport` y componente de desglose compartido (documentado en `docs/design/forma.md`).
2. Historial, Dashboard, Calendario (mes, frase y semana), volumen y chips.
3. Revisar altura fija de `WeekHeader` (lista virtualizada) y celdas del Calendario a 390 px.

## En cada PR
`npm run verify`; E2E concretos en local (puertos 5199/5299); capturas antes y después a 390 y
1440 px, claro y oscuro; `CHANGELOG.md`, `MEMORY.md` (tras actualizar con `develop`) y, en el último,
`docs/roadmap/backlog-2026-11.md` si la PM no lo lleva.

## Riesgos
- Strava podría devolver vatios estimados en streams → paso 0.
- La consulta de detección lee el JSON en el servidor: se limita a candidatas y a un resultado.
- Los PR 1 y 3 tocan textos que B6 revisará: aquí solo cambia «TSS» y la jerarquía.
- Cuatro cifras por semana en 390 px: se recorta distancia antes que tiempo.
