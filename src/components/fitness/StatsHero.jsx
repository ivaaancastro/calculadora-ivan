import React from 'react';
import { Hero, Stat } from '../ui';
import { buildStatsNarrative } from '../../utils/statsNarrative';
import { GlossaryInfo } from '../common/GlossaryInfo';

/**
 * Resumen fijo de Rendimiento (Capa 6, PR 18; RF-D1, RF-D7): Forma (TSB) protagonista con el chip del estado de forma y, debajo,
 * Carga 7 d. Cada cifra aparece solo aquí; las pestañas no las repiten.
 */
export const StatsHero = ({ metrics }) => {
    const { figure, chip, kpis } = buildStatsNarrative({ metrics });
    if (kpis.length === 0) return null;
    return (
        <Hero
            data-stats="hero"
            aria-label="Resumen de hoy"
            className="pt-5"
            layout="stack"
            eyebrow="Hoy"
            chip={chip}
            label={figure && <span className="flex items-center gap-1.5">{figure.label}<GlossaryInfo id={figure.metric} /></span>}
            value={figure?.value}
            metric={figure?.metric}
            tone={figure?.metric === 'tsb' ? 'tsb' : 'ink'}
        >
            <div data-stats="kpis" className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-5 pt-5 border-t border-line">
                {kpis.map((k) => (
                    <Stat
                        key={k.id}
                        data-stats="kpi"
                        label={k.label}
                        value={k.value}
                        metric={k.metric}
                        sub={k.sub}
                        className="min-w-0"
                    />
                ))}
            </div>
        </Hero>
    );
};
