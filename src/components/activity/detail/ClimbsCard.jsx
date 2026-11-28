import React, { memo } from 'react';
import { Card } from '../../ui';

const CATEGORY_TONE = {
    HC: 'bg-inverse-2 text-ink-inverse',
    1: 'bg-hr-tint text-hr-ink',
    2: 'bg-power-tint-2 text-power-ink',
    3: 'bg-speed-tint text-speed-ink',
    4: 'bg-surface-2 text-ink-3',
};

/** Subidas de la sesión. Sin subidas no hay tarjeta (RF4). */
export const ClimbsCard = memo(function ClimbsCard({ climbs }) {
    if (!climbs?.length) return null;
    return (
        <Card as="section" data-detail="climbs" variant="detail" className="p-card md:p-card-lg space-y-2">
            <h3 className="text-sm font-semibold text-ink">Subidas</h3>
            <ol className="divide-y divide-hairline">
                {climbs.map((c) => (
                    <li key={c.index} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                        <span className={`w-8 shrink-0 rounded-md py-0.5 text-center text-2xs font-bold ${CATEGORY_TONE[c.category] || CATEGORY_TONE[4]}`}>
                            <span className="sr-only">Categoría </span>{c.category}
                        </span>
                        <span className="text-[13px] font-semibold text-ink">Subida {c.index}</span>
                        <span className="ml-auto font-mono text-[12px] tabular-nums text-ink-3">
                            {c.distance} km · +{c.gain} m · {c.avgGrade} % · VAM {c.vam} m/h · {c.timeStr}
                        </span>
                    </li>
                ))}
            </ol>
        </Card>
    );
});
