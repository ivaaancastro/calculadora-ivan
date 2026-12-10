import { describe, it, expect } from 'vitest';
import { buildCoachSummary, MAX_CHARS } from '../../utils/coachSummary';
import { BENEFIT_IDS, benefitLabel } from '../../utils/trainingBenefit';
import { GLOSSARY } from '../../utils/glossary';

const SPORTS = ['bike', 'run', 'hike', 'strength', 'generic'];
const CONTEXTS = [
    {},
    { isRecent: true, form: -35, ctl: 40, load7: 400, typicalTss: 60, hardBefore: 2 },
    { isRecent: true, form: -22, ctl: 40, load7: 150, typicalTss: 60, hardBefore: 1 },
    { isRecent: true, form: 20, ctl: 40, load7: 280, typicalTss: 60, hardBefore: 0 },
    { isRecent: false, form: -40, ctl: 40, load7: 400, typicalTss: 60, hardBefore: 0 },
    { ctl: 40, load7: 400, typicalTss: 30 },
];
const DRIFTS = [null, 12, 1];

/** Todas las combinaciones de etiqueta × deporte × contexto × avisos × deriva. */
const cases = [];
for (const id of [...BENEFIT_IDS, null]) {
    for (const sport of SPORTS) for (const context of CONTEXTS) for (const driftPct of DRIFTS) for (const loadWarning of [false, true]) {
        for (const tss of [20, 200]) cases.push({ id, sport, context, driftPct, loadWarning, tss });
    }
}
const run = (c, minutes = 90) => buildCoachSummary({ benefit: c.id ? { id: c.id, loadWarning: c.loadWarning, tss: c.tss } : null, sport: c.sport, minutes, driftPct: c.driftPct, context: c.context });

describe('coachSummary · calidad (§8.4)', () => {
    it('2–4 frases, ≤ 280 caracteres y siempre «Para mañana»', () => {
        for (const c of cases) {
            const r = run(c);
            const total = [r.summary, r.tomorrow].join(' ');
            expect(r.sentences.length, JSON.stringify(c)).toBeGreaterThanOrEqual(2);
            expect(r.sentences.length, JSON.stringify(c)).toBeLessThanOrEqual(4);
            expect(total.length, JSON.stringify(c)).toBeLessThanOrEqual(MAX_CHARS);
            expect(r.tomorrow).toMatch(/^Para mañana: /);
        }
    });

    it('no nombra ningún beneficio ni repite cifras visibles (%, W, IF, TSS)', () => {
        const names = BENEFIT_IDS.map((id) => benefitLabel(id).toLowerCase());
        for (const c of cases) {
            const text = [run(c).summary, run(c).tomorrow].join(' ').toLowerCase();
            for (const n of names) expect(text, `${n} en ${JSON.stringify(c)}`).not.toContain(n);
            expect(text).not.toMatch(/\d\s?%|\d\s?w\b|\btss\b|\bif\b|\bctl\b|\bforma\b/);
        }
    });

    it('es determinista', () => {
        const c = cases[123];
        expect(run(c)).toEqual(run(c));
    });
});

describe('coachSummary · coherencia con la etiqueta', () => {
    const textOf = (c) => { const r = run(c); return `${r.summary} ${r.tomorrow}`.toLowerCase(); };
    const sample = (id) => cases.filter((c) => c.id === id);

    it('«Recuperación» y «Mantenimiento» no dicen intensidad alta ni sesión dura', () => {
        for (const id of ['recovery', 'maintenance']) for (const c of sample(id)) {
            expect(textOf(c), `${id}`).not.toMatch(/intensidad alta|exigente|dura\b|explosiv|calidad ya/);
        }
    });

    it('«Umbral», «VO₂ máx» y «Capacidad anaeróbica» no dicen ligero ni cómodo', () => {
        for (const id of ['threshold', 'vo2', 'anaerobic']) for (const c of sample(id)) {
            expect(textOf(c), `${id}`).not.toMatch(/ligero|ligera|cómod|tranquil|justa/);
        }
    });

    it('«Base aeróbica» no promete calidad ni dice que fue dura', () => {
        for (const c of sample('base')) expect(textOf(c)).not.toMatch(/sesión dura|sesión exigente|llevas dos días de calidad/);
    });

    it('«Para mañana» sigue la tabla de §8.2', () => {
        const t = (id, context = {}, loadWarning = false) => buildCoachSummary({ benefit: { id, loadWarning, tss: 60 }, minutes: 60, context }).tomorrow;
        expect(t('base', {}, true)).toMatch(/descanso o algo muy suave/);
        expect(t('base', { isRecent: true, form: -31 })).toMatch(/descanso o algo muy suave/);
        expect(t('threshold', { hardBefore: 1 })).toMatch(/ya llevas dos días de calidad/);
        expect(t('vo2', { hardBefore: 0 })).toMatch(/ya ha hecho su trabajo/);
        expect(t('tempo')).toMatch(/sin otra sesión de calidad/);
        expect(t('base')).toMatch(/subir un punto/);
        expect(t('recovery')).toMatch(/listo para calidad/);
        expect(t('maintenance')).toMatch(/listo para calidad/);
        // Forma baja de una sesión antigua no cuenta para «mañana».
        expect(t('base', { isRecent: false, form: -50 })).toMatch(/subir un punto/);
    });
});

describe('coachSummary · por deporte y sin datos', () => {
    it('senderismo habla de día largo, no de calidad', () => {
        const r = buildCoachSummary({ benefit: { id: 'base', tss: 80 }, sport: 'hike', minutes: 180 });
        expect(r.summary).toMatch(/día largo/);
    });

    it('fuerza: no valora por intensidad y sugiere algo suave', () => {
        const r = buildCoachSummary({ benefit: { id: 'strength' }, sport: 'strength', minutes: 40 });
        expect(r.summary).toMatch(/con cargas/);
        expect(r.tomorrow).toMatch(/suave/);
    });

    it('sin etiqueta: sesión corta o sin pulso ni potencia', () => {
        expect(buildCoachSummary({ benefit: null, minutes: 6 }).summary).toMatch(/demasiado corta/);
        expect(buildCoachSummary({ benefit: null, minutes: 60 }).summary).toMatch(/Sin pulso ni potencia/);
    });

    it('funciona sin contexto de Fitness y Fatiga', () => {
        const r = buildCoachSummary({ benefit: { id: 'base', tss: 60 }, sport: 'run', minutes: 60 });
        expect(r.sentences).toHaveLength(2);
    });

    it('comenta la deriva del pulso solo en sesiones estables de ≥ 45 min', () => {
        const base = { benefit: { id: 'base', tss: 60 }, sport: 'bike' };
        expect(buildCoachSummary({ ...base, minutes: 90, driftPct: 12 }).summary).toMatch(/derivó al alza/);
        expect(buildCoachSummary({ ...base, minutes: 90, driftPct: 1 }).summary).toMatch(/muy estable/);
        expect(buildCoachSummary({ ...base, minutes: 30, driftPct: 12 }).summary).not.toMatch(/derivó/);
        expect(buildCoachSummary({ benefit: { id: 'vo2', tss: 80 }, sport: 'bike', minutes: 90, driftPct: 12 }).summary).not.toMatch(/derivó/);
    });
});

describe('coachSummary · nombres', () => {
    it('cada etiqueta tiene entrada en el glosario y frase en el coach', () => {
        for (const id of BENEFIT_IDS) {
            expect(benefitLabel(id)).toBeTruthy();
            expect(Object.values(GLOSSARY).some((g) => g.name === benefitLabel(id))).toBe(true);
            expect(buildCoachSummary({ benefit: { id, tss: 50 }, minutes: 60 }).summary.length).toBeGreaterThan(10);
        }
    });
});
