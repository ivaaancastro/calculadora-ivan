import React from 'react';
import { formatKm, formatMinutes } from '../../utils/formatters';
import { SPORT_LABELS } from '../../utils/sport';
import { SPORT_DOT } from './sportDot';

const LAYOUT = {
    inline: 'flex flex-wrap items-center gap-x-4 gap-y-1',
    stack: 'flex flex-col gap-0.5',
};

/**
 * Desglose por deporte compartido (B7, RF-5; `docs/design/forma.md`). Recibe las filas de
 * `summarizeBySport`. Con un solo deporte no repite el desglose: deja solo su distancia, porque el
 * tiempo ya está en la cifra de arriba. La distancia solo se escribe si es mayor que 0; con
 * `showTime={false}` salen únicamente los deportes que la tienen.
 */
export const SportSplit = ({ rows = [], showTime = true, layout = 'inline', className = '', ...rest }) => {
    const single = rows.length === 1;
    const shown = rows.filter((r) => r.meters > 0 || (showTime && !single));
    if (shown.length === 0) return null;
    return (
        <ul data-sport-split aria-label="Por deporte" className={`m-0 p-0 list-none tabular-nums ${LAYOUT[layout]} ${className}`} {...rest}>
            {shown.map((r) => (
                <li key={r.sport} data-sport={r.sport} className="flex items-center gap-1.5 min-w-0 whitespace-nowrap">
                    {single ? (
                        <span>{formatKm(r.meters)}</span>
                    ) : (
                        <>
                            <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${SPORT_DOT[r.sport]}`} />
                            <span>
                                <span className="font-semibold">{SPORT_LABELS[r.sport]}</span>
                                {showTime && <> {formatMinutes(r.minutes)}</>}
                                {r.meters > 0 && <>{showTime ? ' · ' : ' '}{formatKm(r.meters)}</>}
                            </span>
                        </>
                    )}
                </li>
            ))}
        </ul>
    );
};
