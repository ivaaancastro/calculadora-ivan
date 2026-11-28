import React, { memo } from 'react';
import { Card, Segmented } from '../../ui';
import { useChartTheme } from '../../charts/useChartTheme';
import { formatMinutes, formatNumber } from '../../../utils/formatters';

/**
 * Tiempo en zonas (spec-detalle-actividad, RF18): una barra horizontal por zona con tiempo,
 * porcentaje y rango a la vista, sin depender de un tooltip. Sin tiempo en ninguna zona no se pinta.
 */
export const ZonesCard = memo(function ZonesCard({ zoneType, zoneOptions = [], onZoneTypeChange, data, paceThresholdIsDefault }) {
    const ct = useChartTheme();
    if (!data?.some((z) => z.pct > 0)) return null;
    const colors = zoneType === 'hr' ? ct.zones.hr : ct.zones.all;
    const unit = zoneType === 'hr' ? ' bpm' : zoneType === 'pace' ? ' /km' : '';
    return (
        <Card as="section" data-detail="zones" variant="detail" className="p-card md:p-card-lg space-y-4">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">Tiempo en zonas</h3>
                {zoneOptions.length > 1 && (
                    <Segmented data-detail="zone-type" variant="pill" optionClassName="max-md:min-h-[44px] max-md:min-w-[64px]" value={zoneType} onChange={onZoneTypeChange} options={zoneOptions} />
                )}
            </div>
            <ul className="space-y-3">
                {data.map((z, i) => (
                    <li key={z.label} data-detail="zone" className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 text-[12px] font-semibold text-ink">
                                {z.label}
                                <span className="ml-2 font-mono font-medium tabular-nums text-ink-4">{z.range}{unit}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[12px] tabular-nums text-ink-3">
                                <span className="font-semibold text-ink">{formatMinutes(z.minutes)}</span>
                                {` · ${formatNumber(z.pct, 0)} %`}
                            </span>
                        </div>
                        <div aria-hidden="true" className="h-2 rounded-full bg-surface-2 overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${z.pct}%`, backgroundColor: colors[i % colors.length] }} />
                        </div>
                    </li>
                ))}
            </ul>
            {zoneType === 'pace' && paceThresholdIsDefault && (
                <p className="text-[12px] text-ink-4">Usando el ritmo umbral por defecto (4:30 /km). Ajústalo en Perfil para zonas exactas.</p>
            )}
        </Card>
    );
});
