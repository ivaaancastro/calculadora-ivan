import React from 'react';
import { useCountUp } from '../../../hooks/useCountUp';
import { Sparkline } from '../../charts/Sparkline';
import { useChartTheme } from '../../charts/useChartTheme';
import { SportSplit } from '../../common/SportSplit';
import { formatMinutes } from '../../../utils/formatters';

/**
 * Cabecera de resumen del historial (B7, RF-5): el tiempo como cifra protagonista, el nº de
 * sesiones (único recuento de la pantalla, Capa 6 RF-D1; `data-count` da el valor final), el
 * desglose por deporte y, en pequeño, la carga. La sparkline son horas por semana.
 * `totals` viene de `summarizeActivities` y `sports` de `summarizeBySport`, sobre los datos
 * filtrados. Con panel lateral (`aside`), desde 1280 px el desglose lo da el panel.
 */
export const ActivitiesSummary = ({ totals, sports = [], weekly = [], aside = false }) => {
    const ct = useChartTheme();
    const minutes = useCountUp(totals.minutes);
    if (totals.count === 0) return null;
    return (
        <section data-history="summary" aria-label="Resumen de actividades" className="px-4 pt-4 pb-3 sm:px-5 sm:pt-5 flex items-end justify-between gap-4 border-b border-line bg-surface motion-safe:animate-rise">
            <div className="min-w-0 space-y-2">
                <div>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Tiempo</p>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
                        <span data-history="summary-time" data-metric="duration" className="text-[40px] sm:text-[44px] leading-none font-semibold tracking-[-0.04em] tabular-nums whitespace-nowrap text-ink">
                            {formatMinutes(minutes)}
                        </span>
                        <span data-history="summary-count" data-metric="activities" data-count={totals.count} className="text-[13px] font-medium text-ink-3 tabular-nums">
                            {totals.count} {totals.count === 1 ? 'sesión' : 'sesiones'}
                        </span>
                    </p>
                </div>
                <SportSplit rows={sports} data-history="summary-sports" className={`text-[13px] text-ink-2-soft ${aside ? 'xl:hidden' : ''}`} />
                {totals.tss > 0 && (
                    <p data-history="summary-load" className="text-[12px] text-ink-4 tabular-nums">Carga {Math.round(totals.tss).toLocaleString('es-ES')}</p>
                )}
            </div>
            {weekly.length >= 3 && (
                <div data-history="summary-spark" className="hidden sm:block shrink-0 text-right">
                    <Sparkline values={weekly} color={ct.series.hours} width={140} height={44} label="Horas por semana" />
                    <p className="mt-1 text-2xs font-semibold uppercase tracking-[0.08em] text-ink-4">Horas por semana</p>
                </div>
            )}
        </section>
    );
};
