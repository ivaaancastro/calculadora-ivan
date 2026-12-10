import { describe, it, expect } from 'vitest';
import { buildCoachSummary, MAX_CHARS } from '../../utils/coachSummary';
import { BENEFIT_IDS, benefitLabel } from '../../utils/trainingBenefit';
import { GLOSSARY } from '../../utils/glossary';

const SPORTS = ['bike', 'run', 'hike', 'strength', 'generic'];
const CONTEXTS = [
    { isRecent: true },
    { isRecent: true, form: -35, eveForm: -10, ctl: 40, load7: 400, typicalTss: 60, hardBefore: 2 },
    { isRecent: true, form: -22, eveForm: -25, ctl: 40, load7: 150, typicalTss: 60, hardBefore: 1 },
    { isRecent: true, form: 20, eveForm: 18, ctl: 40, load7: 280, typicalTss: 60, hardBefore: 0 },
    { isRecent: false, form: -40, ctl: 40, load7: 400, typicalTss: 60, hardBefore: 0 },
    { isRecent: true, ctl: 40, load7: 400, typicalTss: 30 },
    { isRecent: false, ctl: 40 },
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
    it('2–4 frases (1 si es antigua), ≤ 280 caracteres y «Para mañana» solo si es reciente', () => {
        for (const c of cases) {
            const r = run(c);
            const total = [r.summary, r.tomorrow].join(' ');
            expect(r.sentences.length, JSON.stringify(c)).toBeGreaterThanOrEqual(c.context.isRecent ? 2 : 1);
            expect(r.sentences.length, JSON.stringify(c)).toBeLessThanOrEqual(4);
            expect(total.length, JSON.stringify(c)).toBeLessThanOrEqual(MAX_CHARS);
            if (c.context.isRecent) expect(r.tomorrow).toMatch(/^Para mañana: /);
            else expect(r.tomorrow).toBe('');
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
            expect(textOf(c), `${id}`).not.toMatch(/intensidad alta|exigente|dura\b|explosiv|intensa ya/);
        }
    });

    it('«Umbral», «VO₂ máx» y «Capacidad anaeróbica» no dicen ligero ni cómodo', () => {
        for (const id of ['threshold', 'vo2', 'anaerobic']) for (const c of sample(id)) {
            expect(textOf(c), `${id}`).not.toMatch(/ligero|ligera|cómod|tranquil|justa/);
        }
    });

    it('«Base aeróbica» no promete calidad ni dice que fue dura', () => {
        for (const c of sample('base')) expect(textOf(c)).not.toMatch(/sesión dura|sesión exigente|dos días intensos/);
    });

    it('«Para mañana» sigue la tabla de §8.2', () => {
        const t = (id, context = {}, loadWarning = false) => buildCoachSummary({ benefit: { id, loadWarning, tss: 60 }, minutes: 60, context: { isRecent: true, ...context } }).tomorrow;
        expect(t('base', {}, true)).toMatch(/descanso o algo muy suave/);
        expect(t('base', { form: -31 })).toMatch(/descanso o algo muy suave/);
        expect(t('threshold', { hardBefore: 1 })).toMatch(/dos días intensos/);
        expect(t('vo2', { hardBefore: 0 })).toMatch(/ya ha hecho su trabajo/);
        expect(t('tempo')).toMatch(/sin otra sesión intensa/);
        expect(t('base')).toMatch(/subir un punto/);
        expect(t('recovery')).toMatch(/listo para una sesión intensa/);
        expect(t('maintenance')).toMatch(/listo para una sesión intensa/);
        // Forma baja de una sesión antigua no cuenta para «mañana».
        expect(t('base', { form: -50 })).toMatch(/descanso o algo muy suave/);
        expect(buildCoachSummary({ benefit: { id: 'base', tss: 60 }, minutes: 60, context: { isRecent: false, form: -50 } }).tomorrow).toBe('');
    });
});

describe('coachSummary · aviso de carga y forma de la víspera', () => {
    it('con aviso de carga ninguna etiqueta dice que fue cómoda o casi gratis', () => {
        for (const c of cases.filter((x) => x.loadWarning && x.id)) {
            const r = run(c);
            const text = `${r.summary} ${r.tomorrow}`.toLowerCase();
            expect(text, JSON.stringify(c)).not.toMatch(/suman sin gastar|casi no cuesta|sin pretender|se recupera bien|asimila rápido|paseo tranquilo|ligero/);
            if (c.id !== 'strength') expect(text).toMatch(/exigido bastante más/);
        }
    });

    it('«llegas con fatiga/fresco» usa la forma de la víspera, no la de fin de día', () => {
        const b = { benefit: { id: 'base', tss: 60 }, sport: 'run', minutes: 60 };
        const fit = (context) => buildCoachSummary({ ...b, context: { isRecent: true, ...context } }).summary;
        expect(fit({ eveForm: 5, form: -40 })).not.toMatch(/fatiga alta/);
        expect(fit({ eveForm: -25, form: 0 })).toMatch(/fatiga alta/);
        expect(fit({ eveForm: 20, form: -5 })).toMatch(/fresco/);
    });

    it('senderismo intenso habla de monte y desnivel, no de calidad', () => {
        for (const id of ['tempo', 'threshold', 'vo2', 'anaerobic']) {
            expect(buildCoachSummary({ benefit: { id, tss: 90 }, sport: 'hike', minutes: 150 }).summary, id).toMatch(/monte/);
        }
    });
});

describe('coachSummary · por deporte y sin datos', () => {
    it('senderismo habla de día largo, no de calidad', () => {
        const r = buildCoachSummary({ benefit: { id: 'base', tss: 80 }, sport: 'hike', minutes: 180 });
        expect(r.summary).toMatch(/día largo/);
    });

    it('fuerza: no valora por intensidad y sugiere algo suave', () => {
        const r = buildCoachSummary({ benefit: { id: 'strength' }, sport: 'strength', minutes: 40, context: { isRecent: true } });
        expect(r.summary).toMatch(/con cargas/);
        expect(r.tomorrow).toMatch(/suave/);
    });

    it('sin etiqueta: sesión corta o sin pulso ni potencia', () => {
        expect(buildCoachSummary({ benefit: null, minutes: 6 }).summary).toMatch(/demasiado corta/);
        expect(buildCoachSummary({ benefit: null, minutes: 60 }).summary).toMatch(/Sin pulso ni potencia/);
        // Sin duración no es «corta».
        expect(buildCoachSummary({ benefit: null, minutes: 0 }).summary).toMatch(/Sin pulso ni potencia/);
        expect(buildCoachSummary({ benefit: null }).summary).toMatch(/Sin pulso ni potencia/);
    });

    it('funciona sin contexto de Fitness y Fatiga', () => {
        const r = buildCoachSummary({ benefit: { id: 'base', tss: 60 }, sport: 'run', minutes: 60, context: { isRecent: true } });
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
