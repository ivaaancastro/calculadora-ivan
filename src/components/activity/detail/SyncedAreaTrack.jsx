import React, { memo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ReferenceLine, ResponsiveContainer } from 'recharts';
import { chartFigureProps } from '../../charts/chartA11y';
import { useCursor, useZoom } from './cursorStore';

const MARGIN = { top: 4, right: 0, bottom: 2, left: 0 };

/** Lectura de la pista en el punto señalado: lo único que se repinta al mover el cursor. */
function TrackReadout({ format }) {
    const point = useCursor();
    const zoom = useZoom();
    // Fuera del tramo ampliado no hay línea de cursor: tampoco lectura.
    if (!point || (zoom && (point.i < zoom.from || point.i > zoom.to))) return null;
    const text = format(point);
    return text == null ? null : <span data-detail="readout" className="text-xs font-semibold font-mono tabular-nums text-ink">{text}</span>;
}

/**
 * Una pista del análisis (DUP-4): cabecera con nombre, lectura y mínimo, media y máximo del tramo,
 * y un área con la línea de la media sobre el eje compartido (`xKey` + `xDomain`). Memoizada: el
 * cursor no la vuelve a pintar (RF-C5).
 */
export const SyncedAreaTrack = memo(function SyncedAreaTrack({
    data, dataKey, label, summary, color, grid, meanColor, xKey, xDomain, domain, reversed = false, format, stats, mean,
}) {
    return (
        <div data-detail="track" className="px-4 md:px-6 pt-3 pb-1">
            <div className="flex items-baseline justify-between gap-3 min-h-[20px]">
                <h4 className="text-[12px] font-semibold text-ink-3">{label}</h4>
                <TrackReadout format={format} />
            </div>
            {stats && <p data-detail="stats" className="text-[11px] tabular-nums text-ink-4">{stats}</p>}
            <div {...chartFigureProps(label, summary)}>
                <ResponsiveContainer width="100%" height={88}>
                    <AreaChart data={data} margin={MARGIN} accessibilityLayer={false}>
                        <defs>
                            <linearGradient id={`track-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={color} stopOpacity={0.22} />
                                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={grid} opacity={0.5} />
                        <XAxis type="number" dataKey={xKey} domain={xDomain} allowDataOverflow hide />
                        <YAxis reversed={reversed} hide domain={domain} />
                        <Area
                            type="monotone"
                            dataKey={dataKey}
                            stroke={color}
                            fill={`url(#track-${dataKey})`}
                            strokeWidth={1.75}
                            dot={false}
                            activeDot={false}
                            isAnimationActive={false}
                        />
                        {mean != null && <ReferenceLine y={mean} stroke={meanColor} strokeDasharray="4 4" strokeOpacity={0.7} />}
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
});
