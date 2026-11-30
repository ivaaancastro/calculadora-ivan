import React, { memo } from 'react';
import { X } from 'lucide-react';
import { formatPace, formatNumber } from '../../../utils/formatters';
import { Segmented } from '../../ui';
import { useCursor, useCursorStore, useZoomStore } from './cursorStore';

const indexOf = (p) => (p ? p.i : null);

/** «Quitar» el punto señalado; sin él, cómo se usan las gráficas. */
function CursorHint() {
    const store = useCursorStore();
    const active = useCursor(indexOf);
    if (active === null) {
        return (
            <p className="text-[12px] text-ink-4">
                <span className="[@media(pointer:coarse)]:hidden">Arrastra para ampliar un tramo</span>
                <span className="hidden [@media(pointer:coarse)]:inline">Desliza para recorrer; pellizca para ampliar</span>
            </p>
        );
    }
    return (
        <button
            type="button"
            aria-label="Quitar el punto señalado"
            onClick={() => store.set(null, { immediate: true })}
            className="min-h-[32px] max-md:min-h-[44px] -my-1 px-2 flex items-center gap-1 rounded-full text-[12px] font-semibold text-ink-4 hover:text-ink hover:bg-surface-2 active:scale-press transition-paint"
        >
            <X size={14} aria-hidden="true" />
            Quitar punto
        </button>
    );
}

const AXES = [{ value: 'distance', label: 'Distancia' }, { value: 'time', label: 'Tiempo' }];

const PEAK_TONE = {
    hr: { on: 'bg-hr text-white border-hr-strong', off: 'text-hr-ink border-hr-edge hover:bg-hr-tint' },
    power: { on: 'bg-power text-white border-power-strong', off: 'text-power-ink border-power-edge hover:bg-power-tint-2' },
    speed: { on: 'bg-speed text-white border-speed-strong', off: 'text-speed-ink border-speed-edge hover:bg-speed-tint' },
    alt: { on: 'bg-inverse-2 text-ink-inverse border-line-strong', off: 'text-body-soft-2 border-line hover:bg-sunken-9' },
};

/** Picos del entrenamiento: llevan el cursor a ese punto (y quitan el zoom si queda fuera). */
function PeakChips({ peaks, isPaceBased, segment }) {
    const store = useCursorStore();
    const zoom = useZoomStore();
    const active = useCursor(indexOf);
    const items = [
        peaks.hr && { id: 'hr', pt: peaks.hr, label: 'Pico FC', value: `${peaks.hr.hr} lpm` },
        peaks.watts && { id: 'power', pt: peaks.watts, label: 'Pico W', value: `${peaks.watts.watts} W` },
        peaks.speed && { id: 'speed', pt: peaks.speed, label: isPaceBased ? 'Mejor ritmo' : 'Vel. máx.', value: isPaceBased ? `${formatPace(peaks.speed.pace)} /km` : `${formatNumber(peaks.speed.speed, 1)} km/h` },
        peaks.alt && { id: 'alt', pt: peaks.alt, label: 'Cima', value: `${peaks.alt.alt} m` },
    ].filter(Boolean);
    if (!items.length) return null;
    const select = (pt) => {
        if (segment && (pt.i < segment.from || pt.i > segment.to)) zoom.set(null, { immediate: true });
        store.set(pt, { immediate: true });
    };
    return (
        <div data-detail="peaks" className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
            {items.map(({ id, pt, label, value }) => {
                const on = active === pt.i;
                return (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => select(pt)}
                        className={`min-h-[32px] max-md:min-h-[44px] px-3 rounded-full text-[12px] font-semibold shrink-0 border transition-paint active:scale-press flex items-center gap-1.5 ${on ? PEAK_TONE[id].on : `bg-surface-card ${PEAK_TONE[id].off}`}`}
                    >
                        <span>{label}</span>
                        <span className="font-mono tabular-nums">{value}</span>
                    </button>
                );
            })}
        </div>
    );
}

/**
 * Cabecera de la tarjeta de gráficas: el eje horizontal y los picos, junto a lo que controlan
 * (RF-D3). `onAxisChange` es `null` si la actividad no tiene distancia.
 */
export const TelemetryPanel = memo(function TelemetryPanel({ peaks, isPaceBased, axis, onAxisChange, segment }) {
    return (
        <div data-detail="telemetry" className="px-4 md:px-6 pt-4 md:pt-5 pb-3 space-y-3 border-b border-hairline">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h3 className="text-sm font-semibold text-ink">Segundo a segundo</h3>
                {onAxisChange && (
                    <Segmented
                        label="Eje horizontal"
                        options={AXES}
                        value={axis}
                        onChange={onAxisChange}
                        optionClassName="max-md:min-h-[44px]"
                    />
                )}
            </div>
            <div className="flex items-center min-h-[24px]"><CursorHint /></div>
            <PeakChips peaks={peaks} isPaceBased={isPaceBased} segment={segment} />
        </div>
    );
});
