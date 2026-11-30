import { formatDuration, formatNumber } from '../../../utils/formatters';

const TIME_STEPS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400];

const distanceStep = (rough) => {
    const power = 10 ** Math.floor(Math.log10(rough));
    return [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough);
};

/** Marcas «redondas» del eje horizontal compartido: `{ value, fraction, label }`. */
export function axisTicks([min, max], axis, count = 5) {
    const span = max - min;
    if (!(span > 0)) return [];
    const rough = span / count;
    const step = axis === 'distance'
        ? distanceStep(rough)
        : TIME_STEPS.find((s) => s >= rough) ?? Math.ceil(rough / 14400) * 14400;
    const decimals = step >= 1000 ? 0 : step >= 100 ? 1 : 2;
    const ticks = [];
    for (let k = Math.ceil(min / step); k * step <= max + step * 1e-6; k++) {
        const value = k * step;
        ticks.push({
            value,
            fraction: (value - min) / span,
            label: axis === 'distance' ? `${formatNumber(value / 1000, decimals)} km` : formatDuration(value),
        });
    }
    return ticks;
}
