/** Índices separados por menos de esto pertenecen a la misma pasada por un sitio. */
const SAME_PASS = 5;

/**
 * Muestra del recorrido más cercana a `target` (spec-detalle-actividad, RF7). `points` son
 * `{x, y}` en píxeles (o `null`). Si la ruta pasa varias veces por el sitio (otra pasada a menos
 * de `tolerance` de la mejor), gana la más próxima en el tiempo al punto anterior.
 * Devuelve -1 si nada queda a `maxDistance`.
 */
export function nearestOnRoute(points, target, { maxDistance = Infinity, tolerance = 8, times, prevTime = null } = {}) {
    const distances = points.map((p) => (p ? Math.hypot(p.x - target.x, p.y - target.y) : Infinity));
    let min = Infinity;
    for (const d of distances) if (d < min) min = d;
    if (min > maxDistance) return -1;

    const passes = [];
    let last = -Infinity;
    for (let i = 0; i < distances.length; i++) {
        if (distances[i] > min + tolerance) continue;
        if (i - last > SAME_PASS) passes.push(i);
        else if (distances[i] < distances[passes[passes.length - 1]]) passes[passes.length - 1] = i;
        last = i;
    }
    if (prevTime === null || !times) return passes.reduce((a, b) => (distances[b] < distances[a] ? b : a));
    return passes.reduce((a, b) => (Math.abs(times[b] - prevTime) < Math.abs(times[a] - prevTime) ? b : a));
}
