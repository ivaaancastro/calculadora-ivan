import React from 'react';
import {
    ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
    Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import { useChartTheme } from '../charts/useChartTheme';
import { useChartMotion } from '../charts/useChartMotion';
import { chartTooltipStyle, Segmented } from '../ui';
import { StatsCard } from './StatsCard';
import { chartFigureProps, summarizeSeries } from '../charts/chartA11y';
import { axisProps } from '../charts/axisProps.js';
import { formatNumber } from '../../utils/formatters';

export const WeeklyVolumeAndFocusCard = ({
    weeklyChart,
    zonesChart,
    intensityTimeframe,
    setIntensityTimeframe
}) => {
    const ct = useChartTheme();
    const motion = useChartMotion();
    const enter = motion.active ? motion.props : {};
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            <StatsCard
                id="volume"
                title="Volumen semanal"
                info="Horas y carga de entrenamiento de cada semana. Las barras (eje izquierdo) son las horas y la línea (eje derecho), la carga."
                className="lg:col-span-2 flex flex-col"
            >
                <div className="flex-1 min-h-[240px]" {...chartFigureProps('Volumen semanal', summarizeSeries(weeklyChart, [{ key: 'hours', label: 'Horas' }, { key: 'tss', label: 'Carga' }]))}>
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={weeklyChart}>
                            <CartesianGrid strokeDasharray="2 2" stroke={ct.anatomy.gridZinc} opacity={0.1} vertical={false} />
                            <XAxis dataKey="dateLabel" {...axisProps(ct, { fill: ct.anatomy.tick, fontWeight: null })} minTickGap={15} />
                            <YAxis yAxisId="hours" {...axisProps(ct, { fill: ct.series.hours, fontWeight: null })} tickFormatter={(v) => v.toLocaleString('es-ES')} />
                            <YAxis yAxisId="load" orientation="right" {...axisProps(ct, { fill: ct.series.tss, fontWeight: null })} />
                            <RechartsTooltip contentStyle={chartTooltipStyle(ct)} itemStyle={{ color: ct.tooltip.ink }} formatter={(v, name) => [name === 'Horas' ? formatNumber(v, 1) : v, name]} isAnimationActive={false} cursor={{ stroke: ct.anatomy.cursorZinc, strokeWidth: 1 }} />
                            <Bar yAxisId="hours" dataKey="hours" name="Horas" fill={ct.series.hours} opacity={1} radius={[4, 4, 0, 0]} barSize={20} {...enter} />
                            <Line yAxisId="load" type="monotone" dataKey="tss" name="Carga" stroke={ct.series.tss} strokeWidth={3} dot={false} {...enter} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </StatsCard>

            <StatsCard
                id="focus"
                title="Horas por zona"
                actions={
                    <Segmented
                        variant="card"
                        size="sm"
                        aria-label="Periodo de las horas por zona"
                        optionClassName="px-3 py-1"
                        value={intensityTimeframe}
                        onChange={setIntensityTimeframe}
                        options={['28d', '90d'].map((t) => ({ value: t, label: t.toUpperCase() }))}
                    />
                }
            >
                {zonesChart.some((z) => z.hours > 0) ? (
                    <ul className="m-0 p-0 list-none flex flex-col gap-3">
                        {zonesChart.filter((z) => z.hours > 0).map((z) => (
                            <li key={z.name} className="flex justify-between items-center gap-3 text-sm">
                                <span className="flex items-center gap-2 text-ink min-w-0">
                                    <span aria-hidden="true" className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: z.fill }} />
                                    <span className="truncate">{z.name}</span>
                                </span>
                                <span className="font-mono text-[12px] text-ink-3 tabular-nums">{formatNumber(z.hours, 1)} h</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-ink-3">Sin pulso registrado en el periodo.</p>
                )}
            </StatsCard>
        </div>
    );
};
