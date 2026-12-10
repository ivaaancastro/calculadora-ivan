import React from 'react';
import { SportSplit } from '../../common/SportSplit';
import { formatMinutes } from '../../../utils/formatters';
import { summarizeBySport } from '../../../utils/activityGroups';

/**
 * Cabecera de semana del historial: «Semana del 17 nov», sesiones, tiempo, distancia y, atenuada,
 * la carga (B7, RF-5). Va en una sola línea porque la lista virtualizada le da una altura fija:
 * la distancia total solo existe si la semana es de un deporte (en móvil se oculta); con varios,
 * la de cada uno aparece desde `lg` y por debajo queda solo el tiempo.
 */
export const WeekHeader = ({ group, refYear }) => {
    const start = new Date(`${group.key}T00:00:00`);
    const opts = { day: 'numeric', month: 'short' };
    if (start.getFullYear() !== refYear) opts.year = 'numeric';
    const { count, minutes, tss } = group.totals;
    const sports = summarizeBySport(group.items);
    return (
        <div data-history="week" className="h-full px-4 bg-sunken border-b border-line flex items-center justify-between gap-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3">
            <span className="truncate"><span className="max-[359px]:hidden">Semana del </span>{start.toLocaleDateString('es-ES', opts)}</span>
            <span className="shrink-0 flex items-center gap-1.5 tabular-nums normal-case tracking-normal font-medium">
                <span className="whitespace-nowrap">{count} act · {formatMinutes(minutes)}</span>
                <SportSplit
                    rows={sports}
                    showTime={false}
                    className={`flex-nowrap before:content-['·'] before:-mr-2.5 ${sports.length > 1 ? 'max-lg:hidden' : 'max-sm:hidden'}`}
                />
                {tss > 0 && <span className="whitespace-nowrap font-normal text-ink-4">· Carga {Math.round(tss)}</span>}
            </span>
        </div>
    );
};
