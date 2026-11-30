# Spec — CI por debajo de 4 minutos

- **ID:** `ci-e2e-mas-rapido` · **Fecha:** 2026-11-30 · **Estado:** implementada (aprobada 2026-11-30; D1–D3: A)

## 1. Objetivo
Que el CI de cada PR termine en menos de 4 minutos con margen, sin quitar pruebas.

## 2. Medidas

### CI (14 ejecuciones correctas del 2026-11-30)
| Parte | Tiempo |
|-------|--------|
| Job `check` | 50–79 s (no es el cuello de botella) |
| Job `e2e` completo | **216–340 s** |
| · `npx playwright test` | 180–303 s |
| · `Initialize containers` | 19–30 s |
| · checkout + node + `npm ci` | 11–16 s |

La misma suite tarda 180 s o 303 s según el runner: hay que diseñar para el caso lento.
Repositorio público: runners estándar de 4 vCPU, ya con 4 workers; los minutos no se facturan.

### Local (8 CPU, cargada por otras sesiones: orientativo; 248 pruebas, 25 omitidas, 4 workers)
| Servidor | Playwright | CPU (user+sys) | Suma de pruebas |
|----------|-----------|----------------|-----------------|
| `vite` (desarrollo, hoy) | 185 s | 650 s | 653 s |
| `vite build` + `vite preview` | 122 s y 115 s | 270 s y 222 s | 431 s |

La build tarda 4,5 s. El servidor de desarrollo entrega cientos de módulos sin empaquetar en cada prueba.

### Dónde se va el tiempo
- `layout.spec.js`: 197 de 653 s (74 pruebas). El resto está repartido; ninguna prueba pasa de 8,2 s.
- No hay `waitForTimeout`, ni modo `serial`. La única pausa (16 ms por paso del gesto) es necesaria.
- `npm` ya usa caché (`npm ci` 3–8 s). Los navegadores vienen en la imagen.

### Hallazgo
Con la build, falla siempre (5/5) `detail-charts.spec.js` «arrastrar amplía todas las gráficas…»:
`path.route-segment` no existe. Causa probable: `RouteSync.jsx` pasa `className` en `pathOptions`, que
Leaflet solo aplica al crear el trazo; en desarrollo lo disimula el doble montaje de StrictMode.
El tramo se ve igual (nada más usa esa clase). Otro fallo aislado (`layout` móvil, «borrar actividades…»)
no se repitió en 10 intentos ni en la segunda vuelta: carga de la máquina.

### Protecciones de rama
`main` y `develop` **no tienen** protección ni rulesets: GitHub no exige ningún check. Aun así se mantienen
los nombres `check` y `e2e`.

## 3. Requisitos
- **RF1** En CI, el E2E corre contra la build de producción servida con `vite preview` (salida `dist-e2e/`,
  ignorada por git y eslint), con las mismas variables de prueba y los service workers bloqueados.
- **RF2** El E2E se reparte en 2 shards en paralelo (`--shard=i/2`), `fail-fast: false`.
- **RF3** Un job llamado `e2e` depende de los shards, se ejecuta siempre y falla si alguno falla o se cancela.
  En PRs desde forks se omite, como hoy.
- **RF4** Si un shard falla, sube su informe con un nombre propio.
- **RF5** El mismo conjunto de pruebas que hoy; la suma de los shards coincide con el total.
- **RF6** En local sigue el servidor de desarrollo; `E2E_PREVIEW=1` reproduce el modo del CI.

## 4. Criterios de aceptación
- [x] En 3 ejecuciones del CI del PR, el workflow completo tarda < 4 min en todas (esperado: 2–3 min).
- [x] Tabla antes/después en el PR, con tiempos del CI.
- [x] 248 pruebas contadas entre los dos shards (o el total de `develop` ese día), sin nuevos reintentos.
- [x] El job `e2e` informa en el PR.
- [x] `AGENTS.md` §8 bis actualizado (objetivo < 4 min, shards, build).

## 5. Decisiones para el usuario
| # | Decisión | Opciones | Recomendada |
|---|----------|----------|-------------|
| D1 | Modo del E2E | **A:** build en CI, desarrollo en local · B: build en los dos | A |
| D2 | Reparto | **A:** 2 shards · B: sin shards (estimado ~4 min en runner lento: sin margen) · C: 3 shards (poco más) | A |
| D3 | Pérdida al probar la build | **A:** aceptarla · B: además, `intervals-sync` en modo desarrollo (un paso más) | A |

Sobre D3: no se quita ninguna prueba, pero en CI deja de ejercitarse StrictMode (doble montaje) y no salen
los avisos de desarrollo de React. `intervals-sync.spec.js` seguiría cazando el bucle original, no un fallo
que solo apareciese con doble montaje. A cambio se prueba lo que se despliega (ya ha destapado una diferencia).

## 6. Fuera de alcance
Quitar o fusionar pruebas, subir workers, job `check`, regresión visual.
