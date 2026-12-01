import React, { memo } from 'react';
import { Bike, Footprints, Mountain, Dumbbell, Activity as ActivityIcon, ArrowUpRight, ChevronDown } from 'lucide-react';
import { InfoPopover } from '../../ui';
import { detectSportType, pickHeroMetrics } from '../../../utils/activityMetricsBySport';
import { activityTypeLabel } from '../../../utils/sport';
import { GLOSSARY } from '../../../utils/glossary';

const SPORT_META = {
    bike: { label: 'Ciclismo', icon: Bike },
    run: { label: 'Carrera', icon: Footprints },
    hike: { label: 'Senderismo', icon: Mountain },
    strength: { label: 'Fuerza', icon: Dumbbell },
    generic: { label: 'Actividad', icon: ActivityIcon },
};

/** Cada cifra es su propio disparador: al pulsarla se explica qué es. */
const MetricInfo = ({ metric, children }) => {
    const text = GLOSSARY[metric.metricId];
    return (
        <InfoPopover
            title={text?.name ?? metric.label}
            content={text?.description}
            label={`${metric.label}: ${[metric.value, metric.unit].filter(Boolean).join(' ')}. Más información`}
        >
            {children}
        </InfoPopover>
    );
};

/** Cifras secundarias en rejilla de filas etiqueta · valor. */
const MetricLedger = ({ metrics, name }) => (
    <div data-detail={name} className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 xl:grid-cols-4">
        {metrics.map((m) => (
            <MetricInfo key={m.id} metric={m}>
                <div data-detail="ledger-row" className="flex items-baseline justify-between gap-3 py-2.5 border-b border-hairline min-w-0">
                    <span className="min-w-0 text-[12px] leading-tight font-medium text-ink-3">{m.label}</span>
                    <span className="flex items-baseline gap-1 shrink-0">
                        <span className={`text-sm font-semibold tabular-nums ${m.accent || 'text-ink'}`}>{m.value}</span>
                        {m.unit && <span className="text-2xs font-medium text-ink-4">{m.unit}</span>}
                    </span>
                </div>
            </MetricInfo>
        ))}
    </div>
);

/**
 * Cabecera del detalle: título, fecha y cifras a todo el ancho. El mapa va debajo, junto a las
 * gráficas (spec-detalle-actividad, D1).
 */
export const DetailHero = memo(function DetailHero({ activity, dateStr, metrics, themeColor }) {
    const sport = detectSportType(activity.type);
    const { label, icon: Icon } = SPORT_META[sport] || SPORT_META.generic;
    const { hero, rest, more } = pickHeroMetrics(sport, metrics);
    return (
        <section data-detail="hero" className="min-w-0">
            <div
                className="hero-rule relative pt-5 min-w-0 flex flex-col gap-5 [font-feature-settings:'tnum'_1,'cv11'_1,'ss03'_1]"
                style={{ '--hero-accent': themeColor }}
            >
                <div className="space-y-2">
                    <p data-detail="eyebrow" className="motion-safe:animate-rise flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">
                        <Icon size={14} strokeWidth={2.25} style={{ color: themeColor }} aria-hidden="true" />
                        <span>{label}</span>
                        <span aria-hidden="true" className="text-ink-4">·</span>
                        <span className="font-mono normal-case tracking-normal font-medium text-ink-4 truncate">{dateStr}</span>
                    </p>
                    <h1 data-detail="title" className="motion-safe:animate-rise motion-safe:[animation-delay:0.05s] text-[26px] sm:text-[32px] leading-[1.1] font-bold tracking-[-0.03em] text-ink [text-wrap:balance]">
                        {activity.name || activityTypeLabel(activity.type)}
                    </h1>
                    {activity.strava_id && (
                        <a
                            data-detail="strava"
                            href={`https://www.strava.com/activities/${activity.strava_id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 min-h-[32px] max-md:min-h-[44px] text-[12px] font-semibold text-ink-3 hover:text-ink transition-colors"
                        >
                            Ver en Strava <ArrowUpRight size={14} className="text-strava" aria-hidden="true" />
                        </a>
                    )}
                </div>

                {hero.length > 0 && (
                    <div data-detail="figures" style={{ gridTemplateColumns: `repeat(${hero.length}, minmax(0, 1fr))` }} className="grid [&>*+*]:border-l [&>*+*]:border-line">
                        {hero.map((m) => (
                            // Separador y márgenes van aquí: el disparador de la explicación es redondeado e hijo único.
                            <div key={m.id} data-detail="figure" className="grid grid-cols-1 min-w-0 px-2 first:pl-0 last:pr-0 sm:px-5 lg:px-4 motion-safe:animate-rise motion-safe:[animation-delay:0.12s]">
                                <MetricInfo metric={m}>
                                    <div className="min-w-0 h-full flex flex-col justify-between">
                                        <div className="text-2xs font-semibold uppercase tracking-[0.08em] leading-tight text-ink-4">{m.label}</div>
                                        <div className="mt-1.5 flex items-baseline gap-1 min-w-0">
                                            <span className={`text-[length:clamp(22px,6.1vw,28px)] sm:text-[40px] lg:text-[44px] leading-none font-semibold tracking-[-0.04em] tabular-nums truncate ${m.accent || 'text-ink'}`}>{m.value}</span>
                                            {m.unit && <span className="text-[12px] font-medium text-ink-4 shrink-0">{m.unit}</span>}
                                        </div>
                                    </div>
                                </MetricInfo>
                            </div>
                        ))}
                    </div>
                )}

                {rest.length > 0 && <MetricLedger metrics={rest} name="stats" />}

                {more.length > 0 && (
                    // `key`: al cambiar de actividad vuelve a salir plegado.
                    <details key={activity.id} data-detail="more" className="group -mt-3">
                        <summary className="inline-flex items-center gap-1 min-h-[44px] cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded-md text-[12px] font-semibold text-ink-3 hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-bright">
                            Más métricas <ChevronDown size={14} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                        </summary>
                        <MetricLedger metrics={more} name="more-stats" />
                    </details>
                )}
            </div>
        </section>
    );
});
