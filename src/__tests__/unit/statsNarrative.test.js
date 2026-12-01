import { describe, it, expect } from 'vitest';
import { buildStatsNarrative } from '../../utils/statsNarrative';

const metrics = { ctl: 50, atl: 64, tsb: -14, ctlRaw: 50.2, load7: 320 };

describe('buildStatsNarrative', () => {
    it('sin datos no hay cifra, chip ni KPI', () => {
        expect(buildStatsNarrative({})).toEqual({ figure: null, chip: null, kpis: [] });
        expect(buildStatsNarrative().kpis).toEqual([]);
        expect(buildStatsNarrative({ metrics: null }).figure).toBeNull();
    });
    it('el TSB del PMC protagoniza, con el estado de formState y la carga de 7 días', () => {
        const r = buildStatsNarrative({ metrics });
        expect(r.figure).toEqual({ label: 'Forma (TSB)', value: '-14', metric: 'tsb' });
        expect(r.chip).toEqual({ label: 'Sobrecarga', tone: 'overload' });
        expect(r.kpis).toEqual([{ id: 'load', metric: 'load7', label: 'Carga 7 d', value: 320, sub: 'Suma de los últimos 7 días' }]);
    });
    it('sin frase, consejo, VFC ni estrés (B6, D4 y D5)', () => {
        const r = buildStatsNarrative({ metrics, hrv: { rmssd: 52, baseline: 48, stress: 30 } });
        expect(Object.keys(r)).toEqual(['figure', 'chip', 'kpis']);
        expect(r.kpis.map((k) => k.id)).toEqual(['load']);
    });
    it('sin fitness no se valora la forma ni se pinta un cero', () => {
        const r = buildStatsNarrative({ metrics: { ctl: 0, atl: 3, tsb: -3, ctlRaw: 0, load7: 20 } });
        expect(r.figure).toBeNull();
        expect(r.chip).toBeNull();
        expect(r.kpis.map((k) => k.id)).toEqual(['load']);
    });
});
