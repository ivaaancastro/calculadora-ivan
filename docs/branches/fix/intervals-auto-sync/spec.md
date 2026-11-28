# Spec — Un solo auto-sync de Intervals.icu

- **ID:** `fix-intervals-auto-sync` · **Fecha:** 2026-11-28 · **Estado:** aprobada (2026-11-28; D1 hotfix, D2 un reintento por apertura)
- **Origen:** auditoría B8a, hallazgo S1 (`docs/branches/docs/auditoria-datos/mediciones.md`), decisión D3.

## 1. Problema
En el primer arranque del día, `useIntervalsAutoSync` lanza decenas de sincronizaciones simultáneas (debería ser 1)
y la app cae en «Vaya, algo se ha roto» (`Maximum update depth exceeded`). Con éxito, recargar lo arregla; con un
fallo persistente (clave caducada, error al guardar) se rompe en cada apertura. El código es igual en producción.

**Reproducido** con `e2e/intervals-sync.spec.js` (datos simulados, credenciales falsas, intervals.icu interceptado):
en éxito, 401 y fallo al guardar la fecha salen **54** peticiones de atleta y aparece la pantalla de error.

**Causa:** el efecto depende de `profileQuery` (objeto nuevo en cada render), no hay guarda, y su propio
`setUploadState` vuelve a renderizar. Además, `syncAll` ignora el error del `update` de `intervals_last_synced`
(que además no dispara `catch`: muestra éxito).

## 2. Requisitos
- **RF1** Como máximo **un** intento automático por carga de la app, día y credenciales, acabe bien o mal.
  La guarda vive fuera del render (a nivel de módulo, en memoria) y se marca **antes** de llamar a `syncAll`,
  así que cubre también el «en curso», el doble efecto de StrictMode y un remontaje de `Dashboard`.
- **RF2** El efecto no depende de objetos que cambian en cada render: de `useProfileQuery` solo usa `refetch`.
- **RF3** Al terminar (bien o mal) se quita el indicador de subida. El perfil se vuelve a leer solo si hubo éxito.
- **RF4** Si falla el `update` de `intervals_last_synced`, `syncAll` lo trata como error (aviso, devuelve `null`).
- **RF5** La sincronización manual desde Perfil no usa la guarda: se puede repetir siempre.

## 3. Comportamiento resultante
| Caso | Al abrir | Al recargar el mismo día |
|------|----------|--------------------------|
| Éxito | 1 sync | 0 |
| Fallo (401, guardado) | 1 sync y un aviso | 1 intento más y un aviso |
| Credenciales corregidas sin recargar | 1 sync con las nuevas | según resultado |

Cambio a saber: una pestaña abierta de un día para otro no sincroniza sola hasta recargar (hoy lo haría por el
mismo defecto de re-ejecutarse en cada render).

## 4. Fuera de alcance
Hooks de métricas y `useWellnessData` (B1); límites 429, proxy por Edge Function y refresco de las consultas de
bienestar tras sincronizar (B8b); suscripciones al store sin selector en otros hooks.

## 5. Criterios de aceptación
- `e2e/intervals-sync.spec.js` en verde: exactamente 1 sincronización en éxito, 401 y fallo al guardar la fecha;
  sin pantalla de error; 0 al recargar tras un éxito.
- `npm run verify` en verde y CI < 5 min.
- Ninguna prueba contra la API ni datos reales.

## 6. Diseño técnico
- `src/hooks/useIntervalsAutoSync.js`: guarda de módulo y dependencias estables.
- `src/hooks/useIntervalsSync.js`: comprobar `error` del `update`.
- `e2e/intervals-sync.spec.js` (nuevo; no cambia `mockApp.js`).
- Sin cambios de base de datos, estilos ni rutas.

## 7. Decisiones para el usuario
- **D1 · Producción:** hotfix solo con este fix (recomendado) o release `develop` → `main`. Ver `plan.md`.
- **D2 · Tras un fallo:** reintentar una vez en cada apertura (recomendado: se recupera solo de un error pasajero)
  o no reintentar hasta mañana (guarda en `localStorage`; la sincronización manual seguiría disponible).
