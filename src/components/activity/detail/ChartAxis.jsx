import React from 'react';
import { RotateCcw } from 'lucide-react';
import { formatDuration, formatNumber } from '../../../utils/formatters';
import { axisTicks } from './axisTicks';
import { useCursor, useZoomStore } from './cursorStore';

/** Fracción (0–1) del cursor dentro del tramo visible, o `null` si queda fuera. */
const fractionOf = (point, xs, from, to) => {
    if (!point || point.i < from || point.i > to || !(xs[to] > xs[from])) return null;
    return (xs[point.i] - xs[from]) / (xs[to] - xs[from]);
};

const labelOf = (point) => [
    formatDuration(point.rawTime),
    point.dist !== null ? `${formatNumber(point.dist / 1000, 2)} km` : null,
].filter(Boolean).join(' · ');

/** Línea única del cursor sobre todas las pistas: moverla no repinta las gráficas. */
export function CursorLine({ xs, from, to }) {
    const fraction = fractionOf(useCursor(), xs, from, to);
    if (fraction === null) return null;
    return <span data-detail="cursor-line" className="absolute inset-y-0 w-px -translate-x-1/2 bg-ink-3" style={{ left: `${fraction * 100}%` }} />;
}

/** Etiqueta de la línea: tiempo y kilómetro, centrada sin salirse del eje. */
function CursorLabel({ xs, from, to }) {
    const point = useCursor();
    const fraction = fractionOf(point, xs, from, to);
    if (fraction === null) return null;
    return (
        <span
            data-detail="cursor"
            className="absolute top-0 whitespace-nowrap rounded-full bg-inverse-2 px-2 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-ink-inverse"
            style={{ left: `${fraction * 100}%`, transform: `translateX(-${fraction * 100}%)` }}
        >
            {labelOf(point)}
        </span>
    );
}

/**
 * Pie de las gráficas, a la vista mientras se recorren (RF12, RF15, RF16): el eje X compartido, la
 * etiqueta del cursor y, con zoom, el resumen del tramo y «Restablecer».
 */
export function ChartAxis({ xs, from, to, axis, zoomed, duration, distance }) {
    const zoom = useZoomStore();
    const ticks = axisTicks([xs[from], xs[to]], axis);
    return (
        <div data-detail="axis" className="sticky z-10 bottom-0 border-t border-hairline bg-surface-card px-4 md:px-6 py-1.5 rounded-b-3xl">
            <div className="relative h-6">
                {ticks.map((t) => (
                    <span
                        key={t.value}
                        data-detail="tick"
                        className="absolute top-0.5 whitespace-nowrap font-mono text-[11px] tabular-nums text-ink-4"
                        style={{ left: `${t.fraction * 100}%`, transform: `translateX(-${t.fraction * 100}%)` }}
                    >
                        {t.label}
                    </span>
                ))}
                <CursorLabel xs={xs} from={from} to={to} />
            </div>
            {zoomed && (
                <div data-detail="segment" className="flex items-center justify-between gap-3">
                    <p className="text-[12px] text-ink-3">
                        Tramo{' '}
                        <span className="font-mono font-semibold tabular-nums text-ink">
                            {formatDuration(duration)}
                            {distance !== null && ` · ${formatNumber(distance / 1000, 2)} km`}
                        </span>
                    </p>
                    <button
                        type="button"
                        onClick={() => zoom.set(null, { immediate: true })}
                        className="min-h-[44px] shrink-0 flex items-center gap-1.5 rounded-full border border-line px-4 text-[12px] font-semibold text-ink hover:bg-surface-2 active:scale-press transition-paint"
                    >
                        <RotateCcw size={14} aria-hidden="true" />
                        Restablecer
                    </button>
                </div>
            )}
        </div>
    );
}
