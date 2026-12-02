import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { formatPace, formatNumber } from '../../../utils/formatters';
import { Card, EmptyState } from '../../ui';
import { useChartTheme } from '../../charts/useChartTheme';
import { summarizeSeries } from '../../charts/chartA11y';
import { domainWithHeadroom, domainWithHeadroomReversed } from '../../charts/headroom';
import { axisValues, buildSeries, hasDistance, peakPoints, pointAt, segmentStats } from './chartSeries';
import { useCursorStore, useZoom, useZoomStore } from './cursorStore';
import { useScrubZoom } from './useScrubZoom';
import { SyncedAreaTrack } from './SyncedAreaTrack';
import { TelemetryPanel } from './TelemetryPanel';
import { ChartAxis, CursorLine } from './ChartAxis';

// Dominios fijos fuera del render: referencias estables para la memoización de las pistas.
// Con holgura: la línea más alta no toca el borde superior (fix-graficas-tactiles).
const DOMAIN = domainWithHeadroom;
const DOMAIN_PACE = domainWithHeadroomReversed;
const DOMAIN_HR = domainWithHeadroom;
const DOMAIN_ALT = domainWithHeadroom;

const fmtPace = (p) => (p.pace != null ? `${formatPace(p.pace)} /km` : null);
const fmtSpeed = (p) => (p.speed != null ? `${formatNumber(p.speed, 1)} km/h` : null);
const fmtHr = (p) => (p.hr != null ? `${p.hr} lpm` : null);
const fmtWatts = (p) => (p.watts != null ? `${p.watts} W` : null);
const fmtAlt = (p) => {
    if (p.alt == null) return null;
    return `${p.alt} m · ${p.grade > 0 ? '+' : ''}${formatNumber(p.grade, 1)} %`;
};
const fmtCadRun = (p) => (p.cadence != null ? `${p.cadence} ppm` : null);
const fmtCadBike = (p) => (p.cadence != null ? `${p.cadence} rpm` : null);

const whole = (v) => formatNumber(v);
const decimal = (v) => formatNumber(v, 1);

/** «Mín 120 · Media 145 · Máx 171 bpm» del tramo visible. */
const statsLine = (s, format, unit, [low, high] = ['Mín', 'Máx']) => (
    s ? `${low} ${format(s.min)} · Media ${format(s.avg)} · ${high} ${format(s.max)}${unit ? ` ${unit}` : ''}` : null
);

/** Las gráficas con sus datos ya cargados. */
function Charts({ streams, sport, isPaceBased, blocks }) {
    const ct = useChartTheme();
    const cursor = useCursorStore();
    const zoom = useZoomStore();
    const stored = useZoom();
    const count = streams.time.data.length;
    // Un tramo de otra serie (cambio de actividad) no vale.
    const segment = stored && stored.to < count ? stored : null;
    const from = segment?.from ?? 0;
    const to = segment?.to ?? count - 1;

    const withDistance = hasDistance(streams);
    const [chosenAxis, setAxis] = useState('distance');
    const axis = withDistance ? chosenAxis : 'time';
    const xs = axisValues(streams, axis);

    const full = useMemo(() => buildSeries(streams, sport), [streams, sport]);
    const data = useMemo(() => (segment ? buildSeries(streams, sport, segment) : full), [streams, sport, segment, full]);
    const stats = useMemo(() => segmentStats(streams, segment, sport), [streams, segment, sport]);
    // Con la tarjeta «Picos de potencia» (bici), el pico de vatios solo se dice allí (B6, R7).
    const powerCard = Boolean(blocks?.detail?.powerPeaks) && (streams.watts?.data?.length ?? 0) > 30;
    const peaks = useMemo(() => {
        const found = peakPoints(streams, sport);
        return powerCard ? { ...found, watts: null } : found;
    }, [streams, sport, powerCard]);
    const xDomain = useMemo(() => [xs[from], xs[to]], [xs, from, to]);

    const plotRef = useRef(null);
    const point = useCallback((i) => pointAt(streams, sport, i), [streams, sport]);
    const { ref, selection, handlers } = useScrubZoom({ plotRef, xs, time: streams.time.data, segment, cursor, zoom, pointAt: point });

    const has = useMemo(() => ({
        hr: full.some((d) => d.hr > 0),
        watts: full.some((d) => d.watts > 0),
        alt: full.some((d) => d.alt !== null),
        cadence: full.some((d) => d.cadence > 0),
    }), [full]);

    const tracks = useMemo(() => {
        const speedKey = isPaceBased ? 'pace' : 'speed';
        const list = [
            blocks?.charts?.speed !== false && {
                dataKey: speedKey, label: isPaceBased ? 'Ritmo' : 'Velocidad', color: ct.series.pace, domain: isPaceBased ? DOMAIN_PACE : DOMAIN,
                reversed: isPaceBased, format: isPaceBased ? fmtPace : fmtSpeed, unit: isPaceBased ? 'min/km' : 'km/h',
                stats: isPaceBased ? statsLine(stats.pace, formatPace, '/km', ['Mejor', 'Peor']) : statsLine(stats.speed, decimal, 'km/h'),
                mean: stats[speedKey]?.avg,
            },
            has.hr && { dataKey: 'hr', label: 'Frecuencia cardiaca', color: ct.series.hr, domain: DOMAIN_HR, format: fmtHr, unit: 'lpm', stats: statsLine(stats.hr, whole, 'lpm'), mean: stats.hr?.avg },
            has.watts && { dataKey: 'watts', label: 'Potencia', color: ct.series.power, domain: DOMAIN, format: fmtWatts, unit: 'W', stats: statsLine(stats.watts, whole, 'W'), mean: stats.watts?.avg },
            has.alt && { dataKey: 'alt', label: 'Altitud', color: ct.series.altitude, domain: DOMAIN_ALT, format: fmtAlt, unit: 'm', stats: statsLine(stats.alt, whole, 'm'), mean: stats.alt?.avg },
            has.cadence && { dataKey: 'cadence', label: 'Cadencia', color: ct.series.cadence, domain: DOMAIN_HR, format: isPaceBased ? fmtCadRun : fmtCadBike, stats: statsLine(stats.cadence, whole, isPaceBased ? 'ppm' : 'rpm'), mean: stats.cadence?.avg },
        ].filter(Boolean);
        // Alternativa textual de cada pista (A11Y-5).
        return list.map((t) => ({ ...t, summary: summarizeSeries(data, [{ key: t.dataKey, label: t.label }], t.unit ? { unit: t.unit } : undefined) }));
    }, [data, stats, has, isPaceBased, blocks, ct]);

    const missing = [
        blocks?.charts?.power && !has.watts ? 'potencia' : null,
        !has.hr ? 'frecuencia cardiaca' : null,
    ].filter(Boolean);

    return (
        <Card data-detail="charts" variant="detail">
            <TelemetryPanel
                peaks={peaks}
                isPaceBased={isPaceBased}
                axis={axis}
                onAxisChange={withDistance ? setAxis : null}
                segment={segment}
            />
            <div
                ref={ref}
                data-detail="stack"
                role="group"
                aria-label="Gráficas del recorrido. Flechas para mover el cursor, más y menos para ampliar, Escape para restablecer."
                tabIndex={0}
                className="relative touch-pan-y select-none cursor-crosshair outline-offset-[-2px]"
                {...handlers}
            >
                <div className="divide-y divide-hairline pb-2">
                    {tracks.map((t) => (
                        <SyncedAreaTrack
                            key={t.dataKey}
                            data={data}
                            dataKey={t.dataKey}
                            label={t.label}
                            summary={t.summary}
                            color={t.color}
                            grid={ct.anatomy.gridSoft}
                            meanColor={ct.anatomy.axis}
                            xKey={axis === 'distance' ? 'dist' : 'rawTime'}
                            xDomain={xDomain}
                            domain={t.domain}
                            reversed={t.reversed}
                            format={t.format}
                            stats={t.stats}
                            mean={t.mean}
                        />
                    ))}
                </div>
                <div ref={plotRef} aria-hidden="true" className="absolute inset-y-0 left-4 right-4 md:left-6 md:right-6 pointer-events-none">
                    {selection && (
                        <span
                            data-detail="selection"
                            className="absolute inset-y-0 border-x border-ink-3 bg-ink/10"
                            style={{ left: `${Math.min(...selection) * 100}%`, width: `${Math.abs(selection[1] - selection[0]) * 100}%` }}
                        />
                    )}
                    <CursorLine xs={xs} from={from} to={to} />
                </div>
            </div>
            {missing.length > 0 && (
                <p data-detail="missing" className="px-4 md:px-6 py-3 border-t border-hairline text-[12px] text-ink-4">
                    Sin {missing.join(' ni ')} en este registro: el dispositivo no grabó esa serie.
                </p>
            )}
            <ChartAxis xs={xs} from={from} to={to} axis={axis} zoomed={!!segment} duration={stats.duration} distance={stats.distance} />
        </Card>
    );
}

/**
 * Gráficas del análisis (RF-C5): una tarjeta con la telemetría, una pista por serie y el eje
 * compartido. El cursor y el tramo viven en almacenes propios, no en el estado de la página.
 */
export const ActivityCharts = memo(function ActivityCharts({ streams, sport, isPaceBased, blocks }) {
    if (!streams?.time?.data?.length) return <EmptyState className="h-64" title="Sin datos de análisis" />;
    return <Charts streams={streams} sport={sport} isPaceBased={isPaceBased} blocks={blocks} />;
});
