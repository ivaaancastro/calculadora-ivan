/**
 * Series de las gráficas del detalle (spec-detalle-actividad, RF14–RF16). Funciones puras: la
 * serie se vuelve a muestrear desde los datos completos en cada tramo, y las medias se ponderan
 * por tiempo real (`utils/streamTime`), nunca por número de muestras.
 */
import { applyChartBlocks, cadenceFactor } from '../../../utils/activityMetricsBySport';
import { pauseThreshold, timeWeighted } from '../../../utils/streamTime';

/** Puntos que se dibujan como mucho (la gráfica no distingue más). */
const MAX_POINTS = 600;
/** Tramo mínimo al ampliar, en segundos. */
export const MIN_SEGMENT = 30;
/** Ritmo con el que se pinta una parada (min/km). */
const SLOWEST_PACE = 20;

const stepFor = (count) => Math.max(1, Math.floor(count / MAX_POINTS));
const paceOf = (ms) => (ms > 0.1 ? Math.min(SLOWEST_PACE, Number((16.666666666667 / ms).toFixed(2))) : SLOWEST_PACE);
const kmh = (ms) => Number((ms * 3.6).toFixed(1));

/** El punto de la muestra `i`. La pendiente se mide siempre con el paso de la serie completa. */
function rawPoint(streams, i, sport) {
    const time = streams.time.data;
    const dist = streams.distance?.data;
    const alt = streams.altitude?.data;
    const ms = streams.velocity_smooth ? streams.velocity_smooth.data[i] ?? null : null;

    let grade = 0;
    if (i > 0 && dist && alt) {
        const prev = Math.max(0, i - stepFor(time.length));
        const run = dist[i] - dist[prev];
        if (run > 1) grade = Math.max(-30, Math.min(30, ((alt[i] - alt[prev]) / run) * 100));
    }

    return {
        i,
        rawTime: time[i],
        dist: dist?.[i] ?? null,
        grade,
        hr: streams.heartrate?.data[i] ?? null,
        speed: ms === null ? null : kmh(ms),
        pace: ms === null ? null : paceOf(ms),
        alt: alt?.[i] != null ? Math.round(alt[i]) : null,
        watts: streams.watts?.data[i] ?? null,
        cadence: streams.cadence?.data[i] != null ? streams.cadence.data[i] * cadenceFactor(sport) : null,
        latlng: streams.latlng?.data[i] ?? null,
    };
}

/** Un punto de la serie, con las series que el deporte no usa anuladas. */
export const pointAt = (streams, sport, i) => applyChartBlocks([rawPoint(streams, i, sport)], sport)[0];

/** Lo que el mapa necesita para mover el cursor: solo si cada coordenada es una muestra. */
export function routeOf(streams, sport) {
    const times = streams?.time?.data;
    const latlng = streams?.latlng?.data;
    if (!times?.length || latlng?.length !== times.length) return null;
    return { times, pointAt: (i) => pointAt(streams, sport, i) };
}

/** La serie del tramo `[from, to]` (índices de muestra, incluidos), reducida a ~600 puntos. */
export function buildSeries(streams, sport, segment) {
    const count = streams?.time?.data?.length ?? 0;
    if (!count) return [];
    const from = segment?.from ?? 0;
    const to = segment?.to ?? count - 1;
    const step = stepFor(to - from + 1);
    const points = [];
    for (let i = from; i <= to; i += step) points.push(rawPoint(streams, i, sport));
    if (points[points.length - 1].i !== to) points.push(rawPoint(streams, to, sport));
    return applyChartBlocks(points, sport);
}

/** ¿Hay distancia utilizable como eje horizontal? */
export function hasDistance(streams) {
    const dist = streams?.distance?.data;
    const count = streams?.time?.data?.length ?? 0;
    return count > 1 && dist?.length === count && dist[count - 1] > dist[0];
}

/** Valores del eje horizontal (metros o segundos) de todas las muestras. */
export const axisValues = (streams, axis) => (axis === 'distance' ? streams.distance.data : streams.time.data);

/** Índice de `[from, to]` cuyo valor (serie creciente) está más cerca de `x`. */
export function nearestIndex(values, x, from = 0, to = values.length - 1) {
    let lo = from;
    let hi = to;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (values[mid] < x) lo = mid + 1;
        else hi = mid;
    }
    return lo > from && x - values[lo - 1] <= values[lo] - x ? lo - 1 : lo;
}

/**
 * Tramo válido entre dos muestras: en orden y de 30 s como mínimo. `null` si abarca todo
 * (sin zoom).
 */
export function clampSegment(time, a, b, min = MIN_SEGMENT) {
    const last = time.length - 1;
    let from = Math.max(0, Math.min(a, b));
    let to = Math.min(last, Math.max(a, b));
    while (time[to] - time[from] < min && (from > 0 || to < last)) {
        if (to < last) to++;
        if (time[to] - time[from] < min && from > 0) from--;
    }
    return from === 0 && to === last ? null : { from, to };
}

/**
 * Dominio del eje que deja cada dedo sobre el dato en el que empezó: `values` son los dos datos
 * (unidades del eje) y `fractions`, dónde están ahora los dedos (0–1 del ancho). `null` si los
 * dedos se cruzan o se juntan.
 */
export function pinchDomain([v1, v2], [q1, q2], [min, max]) {
    if (Math.abs(q2 - q1) < 0.02) return null;
    const span = (v2 - v1) / (q2 - q1);
    if (!(span > 0)) return null;
    const width = Math.min(span, max - min);
    const start = Math.max(min, Math.min(v1 - q1 * span, max - width));
    return [start, start + width];
}

const extremes = (values, from, to, accept) => {
    let min = null;
    let max = null;
    for (let i = from; i <= to; i++) {
        const v = values[i];
        if (v == null || !accept(v)) continue;
        if (min === null || v < min) min = v;
        if (max === null || v > max) max = v;
    }
    return { min, max };
};

/** Media ponderada por tiempo de las muestras aceptadas; las pausas no cuentan. */
const meanOverTime = (values, time, from, to, limit, accept) => {
    let total = 0;
    let seconds = 0;
    for (let i = from; i <= to; i++) {
        const v = values[i];
        let dt = i === from ? 1 : time[i] - time[i - 1];
        if (dt > limit) dt = 1;
        if (!(dt > 0) || v == null || !accept(v)) continue;
        total += v * dt;
        seconds += dt;
    }
    return seconds ? total / seconds : null;
};

const positive = (v) => v > 0;
const any = () => true;

/** Duración, distancia y mínimo, media y máximo de cada serie en el tramo. */
export function segmentStats(streams, segment, sport) {
    const time = streams.time.data;
    const from = segment?.from ?? 0;
    const to = segment?.to ?? time.length - 1;
    const limit = pauseThreshold(time);
    const dist = streams.distance?.data;

    const stat = (key, accept) => {
        const values = streams[key]?.data;
        if (!values) return null;
        const { min, max } = extremes(values, from, to, accept);
        if (max === null) return null;
        // Potencia y velocidad promedian como las cifras de la actividad: los ceros cuentan.
        const avg = key === 'watts' || key === 'velocity_smooth'
            ? timeWeighted(values.slice(from, to + 1), time.slice(from, to + 1)).avg
            : meanOverTime(values, time, from, to, limit, accept);
        return { min, avg, max };
    };

    const velocity = stat('velocity_smooth', any);

    const cadence = stat('cadence', positive);
    const steps = cadenceFactor(sport);

    return {
        duration: time[to] - time[from],
        distance: dist ? dist[to] - dist[from] : null,
        hr: stat('heartrate', positive),
        watts: stat('watts', (v) => v >= 0),
        alt: stat('altitude', any),
        cadence: cadence && { min: cadence.min * steps, avg: cadence.avg * steps, max: cadence.max * steps },
        speed: velocity && { min: kmh(velocity.min), avg: kmh(velocity.avg), max: kmh(velocity.max) },
        // En ritmo, el máximo de velocidad es el mejor (menor) ritmo.
        pace: velocity && { min: paceOf(velocity.max), avg: paceOf(velocity.avg), max: paceOf(velocity.min) },
    };
}

/**
 * Muestras donde se dan los máximos de la actividad, buscados en los datos completos: el pico de
 * potencia coincide así con el de 1 s de «Picos de potencia».
 */
export function peakPoints(streams, sport) {
    if (!streams?.time?.data?.length) return {};
    const count = streams.time.data.length;
    const find = (key, field) => {
        const values = streams[key]?.data;
        if (!values) return null;
        let best = -1;
        for (let i = 0; i < Math.min(count, values.length); i++) {
            if (values[i] != null && (best < 0 || values[i] > values[best])) best = i;
        }
        if (best < 0 || (key !== 'altitude' && !(values[best] > 0))) return null;
        const point = pointAt(streams, sport, best);
        return point[field] === null ? null : point;
    };
    return {
        hr: find('heartrate', 'hr'),
        watts: find('watts', 'watts'),
        speed: find('velocity_smooth', 'speed'),
        alt: find('altitude', 'alt'),
    };
}
