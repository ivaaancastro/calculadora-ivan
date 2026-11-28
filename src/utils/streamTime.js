/**
 * Streams medidos en segundos reales, no en número de muestras (docs/architecture/metricas.md §3).
 *
 * Cada muestra cubre el intervalo que termina en ella. Un hueco mayor que el umbral de pausa es
 * una pausa; uno menor se rellena con la muestra. La primera muestra cuenta 1 s.
 */

const MIN_PAUSE = 10;
/** En FC, parte mínima de la ventana que debe tener pulso. */
const MIN_HR_COVERAGE = 0.9;

/** `max(10 s, 2 × mediana de los intervalos)`: admite grabaciones gruesas sin verlas como pausas. */
export const pauseThreshold = (time) => {
    const steps = [];
    for (let i = 1; i < (time?.length ?? 0); i++) {
        const dt = time[i] - time[i - 1];
        if (dt > 0) steps.push(dt);
    }
    if (!steps.length) return MIN_PAUSE;
    steps.sort((a, b) => a - b);
    return Math.max(MIN_PAUSE, 2 * steps[Math.floor(steps.length / 2)]);
};

/** Recorre las muestras como `(índice, segundos que cubre, segundos de pausa que la preceden)`. */
const eachSample = (values, time, visit) => {
    const n = Math.min(values?.length ?? 0, time?.length ?? 0);
    if (!n) return;
    const limit = pauseThreshold(time);
    visit(0, 1, 0, limit);
    for (let i = 1; i < n; i++) {
        const dt = Math.round(time[i] - time[i - 1]);
        if (!(dt > 0)) continue;
        // Tras una pausa, la muestra solo cuenta el segundo en que se reanuda.
        if (dt > limit) visit(i, 1, dt - 1, limit);
        else visit(i, dt, 0, limit);
    }
};

const positive = (v) => (v > 0 ? v : 0);

/** Media y suma ponderadas por tiempo, sin pausas. Una muestra sin dato cuenta 0. */
export const timeWeighted = (values, time) => {
    let total = 0;
    let seconds = 0;
    eachSample(values, time, (i, span) => {
        total += positive(values[i]) * span;
        seconds += span;
    });
    return { total, seconds, avg: seconds ? total / seconds : 0 };
};

/**
 * Serie a 1 Hz del tiempo activo para la potencia normalizada: cada pausa se acorta al umbral,
 * rellena con la muestra que la reanuda.
 */
export const activeSeconds = (values, time) => {
    const series = [];
    eachSample(values, time, (i, span, pause, limit) => {
        const length = pause ? limit : span;
        for (let s = 0; s < length; s++) series.push(positive(values[i]));
    });
    return series;
};

/** Sumas acumuladas por segundo transcurrido: valor, segundos con dato y segundos de pausa. */
const prefixSums = (values, time, isHr) => {
    const sum = [0];
    const valid = [0];
    const paused = [0];
    const push = (value, hasData, isPause) => {
        const k = sum.length - 1;
        sum.push(sum[k] + value);
        valid.push(valid[k] + hasData);
        paused.push(paused[k] + isPause);
    };
    eachSample(values, time, (i, span, pause) => {
        for (let s = 0; s < pause; s++) push(0, 0, 1);
        const value = positive(values[i]);
        const hasData = !isHr || value > 0 ? 1 : 0;
        for (let s = 0; s < span; s++) push(value, hasData, 0);
    });
    return { sum, valid, paused };
};

const search = (main, hr, seconds, isHr) => {
    const guard = hr ?? (isHr ? main : null);
    let best = null;
    const end = Math.min(main.sum.length, hr?.sum.length ?? Infinity);
    for (let to = seconds; to < end; to++) {
        const from = to - seconds;
        if (guard) {
            if (guard.paused[to] - guard.paused[from] > 0) continue;
            if (guard.valid[to] - guard.valid[from] < seconds * MIN_HR_COVERAGE) continue;
        }
        const count = isHr ? main.valid[to] - main.valid[from] : seconds;
        const value = (main.sum[to] - main.sum[from]) / count;
        if (value > (best?.value ?? 0)) {
            best = { value };
            if (hr) best.hr = (hr.sum[to] - hr.sum[from]) / (hr.valid[to] - hr.valid[from]);
        }
    }
    return best;
};

/**
 * Mejor ventana de `seconds` segundos reales, o `null` si no hay ninguna.
 * Potencia y velocidad: la pausa y las muestras sin dato valen 0.
 * Con `hr: true` (FC): la ventana no cruza pausas y promedia solo los segundos con pulso.
 * Con `companion` (stream de FC): la ventana debe cumplir la regla de FC y devuelve su pulso medio.
 */
export const bestWindow = (values, time, seconds, companion, { hr: isHr = false } = {}) => {
    if (!values || !time || !(seconds > 0)) return null;
    const hr = companion ? prefixSums(companion, time, true) : null;
    return search(prefixSums(values, time, isHr), hr, seconds, isHr);
};

/** La mejor media de cada duración (0 si no hay ventana), recorriendo el stream una sola vez. */
export const bestAverages = (values, time, durations, { hr: isHr = false } = {}) => {
    if (!values || !time) return durations.map(() => 0);
    const sums = prefixSums(values, time, isHr);
    return durations.map((seconds) => (seconds > 0 ? search(sums, null, seconds, isHr)?.value ?? 0 : 0));
};

/** Mejor media de `seconds` segundos reales; 0 si no hay ninguna ventana. */
export const bestAverage = (values, time, seconds, options) =>
    bestAverages(values, time, [seconds], options)[0];
