# Informe — Carga de datos en Forma (B8a)

2026-11-28 · commit medido `1886c87` (`develop`), build de producción. Tamaños y recuentos **reales** (SQL de solo lectura); peticiones y fallos, **simulados** sobre un perfil calibrado con ellos. Tablas y método: [`mediciones.md`](mediciones.md).

## Resumen
- **El auto-sync de Intervals rompe la app** (S1). Sigue igual en `1886c87`; va en un `fix` aparte.
- Un arranque descarga **8,5 MB (≈ 2,6 MB con gzip)**; el **90 %** son los streams de 95 días (68 actividades), en **todas** las pantallas, incluido el Perfil.
- Pedir el rango «Todo» añade **60 MB (≈ 19 MB con gzip)** y el siguiente cambio de datos lo tira.
- **Hoy no se pierden datos:** hay 533 actividades (límite supuesto 1000), ningún duplicado y ninguna vuelta vacía.
- Con 2 arranques al día (supuesto), son ≈ **155 MB al mes con gzip** (60 × 2,6 MB), sin contar rangos amplios ni sincronizaciones.
- El gzip es orientativo: sale de datos sintéticos y no se midió la compresión de Supabase.

## Veredictos

| # | Sospecha | Veredicto | Cifra |
|---|----------|-----------|-------|
| S1 | Bucle de auto-sync | **Confirmada** | ~53 sincronizaciones simultáneas y pantalla de error; si Intervals falla, en cada apertura. Mismo código en `main` |
| S2 | Streams al arrancar; el refetch borra los históricos | **Confirmada** | 7,7 MB por arranque; 533/533 → 68/534 tras un alta manual, y «Todo» ya no los vuelve a pedir |
| S3 | Bienestar repetido y fuera de react-query | **Confirmada** | 4–6 descargas de 180 días al arrancar en las pestañas principales, 1 al cambiar a Inicio, Rendimiento o Salud, 2 por actividad en el deep sync |
| S4 | `activities` sin paginar; `profiles *` con tokens | **Confirmada en el código; hoy sin efecto en las filas** | 533 actividades. Al ritmo reciente (68 en 95 días) llegaría a 1000 en unos 21 meses; con la media histórica, en unos 4 años. «Max rows» sin verificar. `profiles *` trae los secretos al cliente |
| S5 | Deep sync sin parar con 429 | **Confirmada; sin daño en los datos hoy** | 35 peticiones tras el primer 429; con 429 en `/laps`, 20/20 quedan con vueltas vacías. En la base hay 0 |
| S6 | Las 5 pestañas montadas siempre (y en escritorio la activa, dos veces) | **Confirmada** | A 1440 px, 21 770 nodos ocultos frente a 273 visibles; explica las repeticiones de S3 |
| S7 | Intervals desde el cliente si no hay bienestar | **Confirmada** | 4–6 llamadas por pantalla |
| S8 | Recortar o cargar streams cambia números | **Resuelta para TSS y PMC por B1** (#171); quedan los récords | `usePMCMetrics` ya usa el resumen fuera de la ventana. Las curvas, récords y la detección de umbral del Perfil siguen dependiendo de lo cargado |

## Recortes priorizados

Ahorro por arranque (hoy 8,5 MB; ≈ 2,6 MB gzip). Orden por (ahorro × certeza) / (esfuerzo × riesgo). Esfuerzo: S < 1 día, M 1–3 días, L más.

| P | Recorte | Ahorro estimado | Esf. | Riesgo | Depende de |
|--:|---------|-----------------|:----:|:------:|------------|
| 0 | Arreglar S1 (aparte) | de ~53 a 1 sincronización; ~200 escrituras menos | S | bajo | — |
| 1 | **Una sola consulta de bienestar** en react-query, con columnas explícitas (7 de las pedidas están vacías), sin depender de las actividades | −5 peticiones y ≈ −0,3 MB por arranque; −2 peticiones (~180 KB) por actividad sincronizada | S | bajo | — |
| 2 | **Montar solo el árbol visible** (móvil o escritorio) y las pestañas al visitarlas | −~20 000 nodos en el árbol sobrante; menos instancias y trozos. CPU sin aislar | S–M | medio (gesto de deslizar) | B3/B5 tocan las mismas vistas |
| 3 | **Streams en su propia consulta**, que un refetch no borre | −7,7 MB (≈ −2,4 MB gzip) en cada alta, sync o refetch; arregla S2 | M | medio | — |
| 4 | **Pedir al arrancar solo `time`, `heartrate`, `watts`, `velocity_smooth`** (selección por ruta JSON, sin migración) y el stream completo al abrir el detalle | **−5,0 MB por arranque (−58 % del total)**; «Todo» bajaría de 60 a 21 MB | M | medio: `useActivityStreams` daría por completo un stream parcial | tras P3 |
| 5 | `map_polyline` solo en el detalle y fuera las columnas sin uso | ≈ −0,4 MB; la ligera queda en ≈ 0,1 MB | S | bajo | confirmar `description` |
| 6 | **Strava:** parar al primer 429, no guardar vueltas si `/laps` falla, leer el token una vez | −35 peticiones desperdiciadas por tanda de 20; evita datos incompletos | S | bajo | adelantable a B8b |
| 7 | **Paginar** `activities` (`order` + `range`) y la consulta de pendientes | Corrección futura, no ahorro. Plazo: ~21 meses | S | bajo | — |
| 8 | Guardar los streams en IndexedDB y pedir solo los nuevos | recargas: de 7,7 MB a casi 0 | M | medio (invalidación, cierre de sesión) | P3 |
| 9 | **Resumen por actividad en la base** (TSS, NP, mejores marcas, tiempo en zonas) calculado al sincronizar; streams solo en el detalle. Las columnas `tss`, `np`, `intensity_factor` y `tss_method` ya existen, vacías | arranque ≈ 0,5–1,1 MB (−87 % o más; tamaño del resumen supuesto); «Todo» pasa de 60 MB a KB | L | alto: migración, relleno y recálculo al cambiar zonas o FTP | B8b |
| 10 | Quitar la segunda descarga de planificados y la llamada a Intervals desde el cliente | −1 petición; −4 a −6 con bienestar vacío | S | bajo | — |
| 11 | `profiles` con columnas explícitas, secretos solo en el servidor y revisar las columnas heredadas (`intervalsKey`) | peso despreciable; mejora de seguridad | M–L | medio | B8b |

Los ahorros **no se suman**: P4, P8 y P9 atacan los mismos bytes. Secuencia propuesta: P1 + P2 + P5 (rápidos) → P3 → P4 → P6 → P9 dentro de B8b, que dejaría P4 y P8 casi sin valor si se hace pronto.

## Notas para B8b (sincronización con Strava)
- Cada actividad cuesta 2 llamadas (streams y vueltas): el límite de 100 cada 15 minutos que cita la app da unas 50 actividades por tanda. Confirmar las cuotas vigentes antes de diseñar.
- Mover el deep sync al servidor, con cola, reintentos y lectura de las cabeceras de cuota; hoy es un bucle en la pestaña que se pierde al cerrarla.
- Marcar por separado «sin vueltas» y «vueltas pendientes». No hay filas con `laps: []` que reparar.
- Añadir unicidad `(user_id, strava_id)`: hoy no hay índice que lo impida (0 repetidos). `existingIds` y `after` salen de la lista del cliente; si algún día llega cortada, **podrían insertarse duplicados** (por lectura de código).
- Calcular el resumen por actividad al ingerir (P9) y guardar los streams aparte de la tabla `activities`.

## Lo que no está verificado
- Compresión, latencia y límite de filas («Max rows») de Supabase.
- APIs reales de Intervals y Strava.
- La app con la cuenta real: las pantallas y los flujos son simulados.
- Tiempos en un móvil real; el coste de CPU de S6 no está aislado (las tareas largas de 0,8–1,8 s mezclan cálculo y montaje).
