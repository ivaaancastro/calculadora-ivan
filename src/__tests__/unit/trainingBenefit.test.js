import { describe, it, expect } from 'vitest';
import { trainingBenefit, aerobicEffect, formFactor, BENEFIT_IDS, benefitLabel, paceThresholdSpeed } from '../../utils/trainingBenefit';
import { GLOSSARY } from '../../utils/glossary';
import { settings, activity, build, min, thresholdSpeed } from './fixtures/sessions';

// FC como fracción del LTHR 170.
const hrAt = (pct) => Math.round(170 * pct);
const Z1 = hrAt(0.70); // 119
const Z2 = hrAt(0.85); // 144
const Z3 = hrAt(0.92); // 156
const THR = hrAt(0.98); // 167
const VO2 = hrAt(1.06); // 180

describe('trainingBenefit — casos fijos (spec §7.5)', () => {
    it('T1 rodaje suave de 45 min en Z2: base aeróbica, sin anaeróbico medido', () => {
        const r = trainingBenefit(activity('Run', [{ sec: min(45), hr: Z2 + 4 }]), settings);
        expect(r.id).toBe('base');
        expect(r.aerobic).toBeGreaterThanOrEqual(1.9);
        expect(r.aerobic).toBeLessThanOrEqual(2.4);
        expect(r.anaerobic).toBeNull();
    });

    it('T2 recuperación de 25 min en Z1', () => {
        const r = trainingBenefit(activity('Run', [{ sec: min(25), hr: Z1 }]), settings);
        expect(r.id).toBe('recovery');
        expect(r.aerobic).toBeLessThan(1);
    });

    it('T3 tempo: 20 min en Z3 dentro de 60 min', () => {
        const r = trainingBenefit(activity('Run', [
            { sec: min(20), hr: Z1 }, { sec: min(20), hr: Z3 }, { sec: min(20), hr: Z1 },
        ]), settings);
        expect(r.id).toBe('tempo');
    });

    it('T4 umbral: 3×10 min con 20 min de calentamiento', () => {
        const segs = [{ sec: min(20), hr: Z2 }];
        for (let i = 0; i < 3; i++) segs.push({ sec: min(10), hr: THR }, { sec: min(4), hr: Z1 });
        segs.push({ sec: min(10), hr: Z1 });
        expect(trainingBenefit(activity('Run', segs), settings).id).toBe('threshold');
    });

    it('T5 VO₂ máx: 5×4 min en Z5b+ con 3 min de recuperación', () => {
        const segs = [{ sec: min(15), hr: Z2 }];
        for (let i = 0; i < 5; i++) segs.push({ sec: min(4), hr: VO2 }, { sec: min(3), hr: Z1 });
        segs.push({ sec: min(10), hr: Z1 });
        expect(trainingBenefit(activity('Run', segs), settings).id).toBe('vo2');
    });

    it('T6 fondo largo de 2 h 30: base aeróbica, aeróbico alto y aviso con 2× lo habitual', () => {
        const act = activity('Run', [{ sec: min(150), hr: hrAt(0.88) }]);
        const r = trainingBenefit(act, settings, { typicalTss: 50 });
        expect(r.id).toBe('base');
        expect(r.aerobic).toBeGreaterThanOrEqual(3.5);
        expect(r.loadWarning).toBe(true);
        expect(trainingBenefit(act, settings, { typicalTss: 150 }).loadWarning).toBe(false);
    });

    it('T7 10×30 s a 150 % del FTP: capacidad anaeróbica', () => {
        const segs = [{ sec: min(15), watts: 150, hr: Z2 }];
        for (let i = 0; i < 10; i++) segs.push({ sec: 30, watts: 375, hr: VO2 }, { sec: 90, watts: 100, hr: Z2 });
        segs.push({ sec: min(10), watts: 120, hr: Z1 });
        const r = trainingBenefit(activity('Ride', segs), settings);
        expect(r.id).toBe('anaerobic');
        expect(r.anaerobic).toBeGreaterThanOrEqual(2.5);
        expect(r.efforts).toBe(10);
    });

    it('T8 bici sin potencia a 20+ km/h: base aeróbica, anaeróbico null, nunca sobre-esfuerzo', () => {
        const r = trainingBenefit(activity('Ride', [{ sec: min(90), hr: Z2, speed: 7 }]), settings);
        expect(r.id).toBe('base');
        expect(r.anaerobic).toBeNull();
    });

    it('T9 bici con potencia a ~77 % del IF con picos puntuales: base aeróbica', () => {
        const segs = [];
        for (let i = 0; i < 12; i++) segs.push({ sec: min(9), watts: 170, hr: Z2 }, { sec: 8, watts: 340, hr: Z2 }, { sec: min(1), watts: 150, hr: Z2 });
        const r = trainingBenefit(activity('Ride', segs), settings);
        expect(r.id).toBe('base');
    });

    it('T10 senderismo de 3 h en Z1: nunca recuperación', () => {
        const r = trainingBenefit(activity('Hike', [{ sec: min(180), hr: hrAt(0.76) }]), settings);
        expect(['maintenance', 'base']).toContain(r.id);
    });

    it('T11 el mismo entreno con más Fitness da menos efecto aeróbico', () => {
        const act = activity('Run', [{ sec: min(60), hr: Z2 }]);
        const low = trainingBenefit(act, settings, { ctl: 40 }).aerobic;
        const high = trainingBenefit(act, settings, { ctl: 80 }).aerobic;
        expect(high).toBeLessThan(low);
    });

    it('T12 sin streams: estimado desde el TSS, con la duración en minutos', () => {
        const r = trainingBenefit({ type: 'Run', date: '2026-12-01', duration: 60, hr_avg: 150 }, settings);
        expect(r.estimated).toBe(true);
        expect(r.minutes).toBeNull();
        expect(r.aerobic).toBeGreaterThan(0.5);
        expect(r.anaerobic).toBeNull();
        expect(r.id).not.toBeNull();
    });

    it('T12b sin streams, con TSS e IF de resumen', () => {
        const r = trainingBenefit({ type: 'Run', date: '2026-12-01', duration: 60, tss: 95, intensity_factor: 0.97 }, settings);
        expect(r.id).toBe('threshold');
        expect(r.estimated).toBe(true);
    });

    it('T13 sesión de 8 min: sin etiqueta', () => {
        const r = trainingBenefit(activity('Run', [{ sec: min(8), hr: Z3 }]), settings);
        expect(r.id).toBeNull();
        expect(r.label).toBeNull();
    });

    it('T14 fuerza: etiqueta fija y sin medidores; Workout cuenta como cardio', () => {
        const r = trainingBenefit({ type: 'WeightTraining', date: '2026-12-01', duration: 40, hr_avg: 120 }, settings);
        expect(r.id).toBe('strength');
        expect(r.aerobic).toBeNull();
        expect(r.anaerobic).toBeNull();
        const w = trainingBenefit({ type: 'Workout', date: '2026-12-01', duration: 40, hr_avg: 150 }, settings);
        expect(w.id).not.toBe('strength');
    });

    it('T15 las pausas no suman tiempo en zona', () => {
        const withPause = build([{ sec: min(20), hr: Z3 }, { pause: min(30) }, { sec: min(20), hr: Z3 }]);
        const r = trainingBenefit({ type: 'Run', date: '2026-12-01', duration: 40, streams_data: withPause.streams }, settings);
        expect(r.minutes[2]).toBeGreaterThan(38);
        expect(r.minutes[2]).toBeLessThan(41);
    });
});

describe('trainingBenefit — reglas', () => {
    it('la FC fuera de rango o con saltos imposibles se descarta', () => {
        const noisy = build([{ sec: min(15), hr: Z1 }, { sec: 5, hr: 250 }, { sec: min(15), hr: Z1 }]);
        const r = trainingBenefit({ type: 'Run', date: '2026-12-01', duration: 30, streams_data: noisy.streams }, settings);
        expect(r.minutes.slice(2).every((m) => m === 0)).toBe(true);
    });

    it('carrera con ritmo: los esfuerzos rápidos miden anaeróbico', () => {
        const segs = [{ sec: min(15), hr: Z2, speed: thresholdSpeed * 0.8 }];
        for (let i = 0; i < 8; i++) segs.push({ sec: 40, hr: VO2, speed: thresholdSpeed * 1.4 }, { sec: 80, hr: Z2, speed: thresholdSpeed * 0.7 });
        const r = trainingBenefit(activity('Run', segs), settings);
        expect(r.anaerobic).not.toBeNull();
        expect(r.efforts).toBe(8);
    });

    it('sin datos fisiológicos ni TSS no hay etiqueta', () => {
        const r = trainingBenefit({ type: 'Other', date: '2026-12-01', duration: 60 }, settings);
        expect(r.id).toBeNull();
    });

    it('el efecto aeróbico crece con la carga y no pasa de 5', () => {
        expect(aerobicEffect(20)).toBeLessThan(aerobicEffect(90));
        expect(aerobicEffect(2000)).toBeLessThanOrEqual(5);
        expect(aerobicEffect(0)).toBe(0);
        expect(formFactor(null)).toBe(1);
        expect(formFactor(400)).toBe(2);
    });
});

describe('trainingBenefit — potencia y ritmo', () => {
    it('los 0 W (paradas sin pausar la grabación) cuentan como sesión: los % no suben por pedalear menos', () => {
        // 20 min a umbral de 60 min grabados, la mitad de ellos rodando a 0 W.
        const segs = [{ sec: min(30), watts: 0, hr: Z1 }, { sec: min(10), watts: 240, hr: THR }, { sec: min(10), watts: 120, hr: Z1 }, { sec: min(10), watts: 240, hr: THR }];
        const r = trainingBenefit(activity('Ride', segs), settings);
        expect(r.minutes[0]).toBeGreaterThanOrEqual(39);
        expect(r.id).not.toBe('threshold');
    });

    it('con el medidor roto (todo 0 W) usa las bandas por FC, no el modo estimado', () => {
        const r = trainingBenefit(activity('Ride', [{ sec: min(60), watts: 0, hr: Z2 }]), settings);
        expect(r.estimated).toBe(false);
        expect(r.minutes).not.toBeNull();
        expect(r.id).toBe('base');
    });

    it('un ritmo umbral inválido no da Infinity: anaeróbico null', () => {
        expect(paceThresholdSpeed({ run: { thresholdPace: 'abc' } })).toBeNull();
        expect(paceThresholdSpeed({ run: { thresholdPace: '' } })).toBeCloseTo(thresholdSpeed, 5);
        expect(paceThresholdSpeed({ run: {} })).toBeCloseTo(thresholdSpeed, 5);
        const bad = { ...settings, run: { ...settings.run, thresholdPace: 'xx' } };
        const r = trainingBenefit(activity('Run', [{ sec: min(40), hr: Z2, speed: 3 }]), bad);
        expect(r.anaerobic).toBeNull();
        expect(Number.isFinite(r.aerobic)).toBe(true);
    });
});

describe('coherencia de nombres', () => {
    it('cada etiqueta sale del glosario', () => {
        for (const id of BENEFIT_IDS) expect(benefitLabel(id).trim()).toBeTruthy();
        expect(benefitLabel('vo2')).toBe(GLOSSARY.benefitVo2.name);
        expect(new Set(BENEFIT_IDS.map(benefitLabel)).size).toBe(BENEFIT_IDS.length);
    });
});
