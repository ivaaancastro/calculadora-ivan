import React from 'react';
import { formatKm, formatMinutes } from '../../../utils/formatters';
import { SPORT_LABELS } from '../../../utils/sport';
import { SPORT_DOT } from '../../common/sportDot';

/**
 * Panel lateral (≥ 1280 px): reparto del tiempo por deporte sobre los datos filtrados (filas de
 * `summarizeBySport`). Es donde vive el desglose a ese ancho, así que la cabecera no lo repite.
 * Solo se monta si el historial completo tiene varios deportes; sin resultados no pinta nada.
 */
export const SportBreakdown = ({ rows }) => {
    if (!rows.length) return null;
    const total = rows.reduce((sum, r) => sum + r.minutes, 0);
    return (
        <aside data-history="breakdown" aria-label="Reparto por deporte" className="hidden xl:block self-start sticky top-4">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">Reparto por deporte</h3>
            <ul className="mt-4 space-y-4">
                {rows.map((r) => {
                    const share = total > 0 ? Math.round((r.minutes / total) * 100) : 0;
                    return (
                        <li key={r.sport}>
                            <div className="flex items-baseline justify-between gap-3 text-[13px]">
                                <span className="font-semibold text-ink">{SPORT_LABELS[r.sport]}</span>
                                <span className="tabular-nums text-ink-3 whitespace-nowrap">{formatMinutes(r.minutes)} · {share}%</span>
                            </div>
                            <div className="mt-1.5 h-1.5 rounded-full bg-fill-3 overflow-hidden">
                                <div className={`h-full rounded-full ${SPORT_DOT[r.sport]}`} style={{ width: `${Math.max(3, share)}%` }} />
                            </div>
                            <div className="mt-1 text-[12px] text-ink-4 tabular-nums">
                                {r.count} {r.count === 1 ? 'sesión' : 'sesiones'}{r.meters > 0 && ` · ${formatKm(r.meters)}`}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </aside>
    );
};
