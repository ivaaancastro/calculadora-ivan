import React, { memo } from 'react';
import { Card, Stat } from '../../ui';

/** Mejores medias de potencia de la sesión. Un pico que no se puede calcular no se pinta (RF4). */
export const PowerPeaksCard = memo(function PowerPeaksCard({ peaks }) {
    const list = (peaks || []).filter((p) => p.value > 0);
    if (!list.length) return null;
    return (
        <Card as="section" data-detail="power-peaks" variant="detail" className="p-card md:p-card-lg space-y-4">
            <h3 className="text-sm font-semibold text-ink">Picos de potencia</h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-4">
                {list.map((p) => (
                    <Stat key={p.label} value={p.value} unit="W" sub={p.label} size="sm" mono />
                ))}
            </div>
        </Card>
    );
});
