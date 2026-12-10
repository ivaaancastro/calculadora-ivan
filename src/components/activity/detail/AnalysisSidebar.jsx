import React, { memo } from 'react';
import { Card, InfoPopover } from '../../ui';
import { GLOSSARY } from '../../../utils/glossary';

const Meter = ({ label, value, sub, fill }) => (
    <div className="space-y-2 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-medium text-ink-3">{label}</span>
            <span className="text-sm font-semibold font-mono tabular-nums text-ink">
                {value ?? '—'}{value != null && <span className="text-[12px] font-normal text-ink-4"> / 5</span>}
            </span>
        </div>
        <div data-detail="meter" className="h-2 bg-surface-2 [background-image:repeating-linear-gradient(90deg,transparent_0,transparent_calc(20%-1px),rgb(var(--surface))_calc(20%-1px),rgb(var(--surface))_20%)] rounded-full overflow-hidden">
            <div className={`h-full ${fill}`} style={{ width: `${((value ?? 0) / 5) * 100}%` }} />
        </div>
        {sub && <p className="text-[12px] text-ink-4 truncate">{sub}</p>}
    </div>
);

/** Aviso o nota junto al chip: toda la pastilla abre su explicación (glosario). */
const Pill = ({ entry, tone, attr }) => (
    <InfoPopover title={entry.name} label={`Más información: ${entry.name}`} content={entry.description}>
        <span {...attr} className={`inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-medium border ${tone}`}>{entry.name}</span>
    </InfoPopover>
);

/**
 * Beneficio de la sesión y comentarios (RF-D1): una tarjeta con dos columnas separadas por un filete. El chip de
 * impacto es el único sitio donde se nombra el beneficio; el Coach no lo repite. Sin etiqueta (sesión corta o sin
 * pulso ni potencia) se explica por qué; en fuerza no hay medidores (D4); «Estimado» y «Carga muy alta» son notas
 * aparte del chip (D3, D5).
 */
export const AnalysisSidebar = memo(function AnalysisSidebar({ trainingEffect, fitnessAnalysis }) {
    // El resumen del coach (`coachSummary.js`) nunca nombra el beneficio: el chip es el único sitio.
    const hasCoach = !!(fitnessAnalysis?.summary || fitnessAnalysis?.tomorrow);
    if (!trainingEffect && !hasCoach) return null;
    const te = trainingEffect;
    const isStrength = te?.benefitId === 'strength';
    // El nivel de un medidor que coincide con el chip no se vuelve a escribir (B6, R6).
    const level = (label) => (label === te?.primaryBenefit ? null : label);
    return (
        <Card as="section" data-detail="sidebar" className={`grid ${hasCoach ? 'md:grid-cols-2' : ''}`}>
            <div data-detail="impact" className="p-card md:p-card-lg space-y-5 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="space-y-1 min-w-0">
                        <h3 className="text-sm font-semibold text-ink">{GLOSSARY.impact.name}</h3>
                        <p className="text-[12px] text-ink-4">{isStrength ? 'Sesión de fuerza' : 'Efecto aeróbico y anaeróbico'}</p>
                    </div>
                    {te && (
                        <span data-metric="impact" className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-semibold bg-surface-2 border ${te.benefitColor.replace('text-', 'border-').replace('dark:', '')} ${te.benefitColor}`}>
                            {te.primaryBenefit}
                        </span>
                    )}
                </div>
                {te && (te.estimated || te.loadWarning) && (
                    <div data-detail="notes" className="flex flex-wrap gap-2">
                        {te.loadWarning && <Pill entry={GLOSSARY.benefitHighLoad} attr={{ 'data-detail': 'high-load' }} tone="bg-warning-tint text-warning-ink border-warning-edge-2" />}
                        {te.estimated && <Pill entry={GLOSSARY.benefitEstimated} attr={{ 'data-detail': 'estimated' }} tone="bg-surface-2 text-ink-3 border-hairline" />}
                    </div>
                )}
                {te && !isStrength && (
                    <div className="grid grid-cols-2 gap-6">
                        <Meter label="Aeróbico" value={te.aerobic} sub={level(te.aerobicLabel)} fill={te.aerobic >= 3 ? 'bg-indigo-500' : 'bg-indigo-400'} />
                        <Meter label="Anaeróbico" value={te.anaerobic} sub={te.anaerobic == null ? GLOSSARY.benefitNoAnaerobic.name : level(te.anaerobicLabel)} fill={te.anaerobic >= 3 ? 'bg-purple-600' : 'bg-purple-400'} />
                    </div>
                )}
                <p className={`text-[13px] leading-relaxed text-body ${isStrength ? '' : 'pt-4 border-t border-hairline'}`}>
                    {te ? te.description : GLOSSARY.benefitNoData.description}
                </p>
            </div>

            {hasCoach && (
                <div data-detail="insights" className="p-card md:p-card-lg min-w-0 border-t md:border-t-0 md:border-l border-hairline">
                    <h3 className="text-sm font-semibold text-ink mb-4">Comentarios del entrenador</h3>
                    <div className="space-y-3 text-[13px] leading-relaxed">
                        {fitnessAnalysis.summary && <p className="text-ink-3">{fitnessAnalysis.summary}</p>}
                        {fitnessAnalysis.tomorrow && <p className="font-medium text-ink">{fitnessAnalysis.tomorrow}</p>}
                    </div>
                </div>
            )}
        </Card>
    );
});
