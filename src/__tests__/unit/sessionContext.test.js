import { describe, it, expect } from 'vitest';
import { buildSessionContext } from '../../utils/sessionContext';
import { settings } from './fixtures/sessions';

const point = (date, over = {}) => ({ date, ctl: 40, atl: 50, tsb: -10, dailyTss: 50, ...over });
const series = [
    point('2026-12-01'), point('2026-12-02'), point('2026-12-03'), point('2026-12-04'),
    point('2026-12-05'), point('2026-12-06'), point('2026-12-07', { ctl: 42 }), point('2026-12-08', { ctl: 43, atl: 70, tsb: -27 }),
];
const run = (id, date, tss) => ({ id, type: 'Run', date: `${date}T07:00:00Z`, duration: 60, tss, hr_avg: 150 });

describe('buildSessionContext', () => {
    it('sin datos devuelve todo neutro', () => {
        expect(buildSessionContext({ activity: null })).toEqual({ ctl: null, fatigue: null, form: null, eveForm: null, load7: null, typicalTss: null, hardBefore: 0, isRecent: false });
        const c = buildSessionContext({ activity: run(1, '2026-12-08', 50), settings, today: '2026-12-09' });
        expect(c.ctl).toBeNull();
        expect(c.form).toBeNull();
        expect(c.isRecent).toBe(true);
    });

    it('toma el Fitness de la víspera y la Fatiga y Forma del día', () => {
        const c = buildSessionContext({ activity: run(1, '2026-12-08', 90), series, settings, today: '2026-12-09' });
        expect(c.ctl).toBe(42);
        expect(c.fatigue).toBe(70);
        expect(c.form).toBe(-27);
        expect(c.eveForm).toBe(-10);
        expect(c.load7).toBe(50 * 7);
    });

    it('«ayer u hoy» cuenta como reciente; una sesión de hace una semana, no', () => {
        expect(buildSessionContext({ activity: run(1, '2026-12-07', 50), series, settings, today: '2026-12-08' }).isRecent).toBe(true);
        expect(buildSessionContext({ activity: run(1, '2026-12-01', 50), series, settings, today: '2026-12-08' }).isRecent).toBe(false);
    });

    it('TSS habitual: mediana del mismo deporte en 6 semanas, con al menos 3 sesiones', () => {
        const act = run(9, '2026-12-08', 90);
        const few = [run(1, '2026-12-01', 40), run(2, '2026-12-03', 60)];
        expect(buildSessionContext({ activity: act, activities: few, series, settings, today: '2026-12-08' }).typicalTss).toBeNull();
        const enough = [...few, run(3, '2026-12-05', 50), { ...run(4, '2026-12-06', 400), type: 'Ride' }, run(5, '2026-10-01', 300)];
        expect(buildSessionContext({ activity: act, activities: enough, series, settings, today: '2026-12-08' }).typicalTss).toBe(50);
    });

    it('cuenta los días duros seguidos justo antes', () => {
        const hard = (id, date) => ({ id, type: 'Run', date: `${date}T07:00:00Z`, duration: 60, tss: 120, intensity_factor: 1.1 });
        const easy = (id, date) => ({ id, type: 'Run', date: `${date}T07:00:00Z`, duration: 60, tss: 25, intensity_factor: 0.6 });
        const act = run(9, '2026-12-08', 60);
        const ctx = (activities) => buildSessionContext({ activity: act, activities, series, settings, today: '2026-12-08' });
        expect(ctx([hard(1, '2026-12-07'), hard(2, '2026-12-06'), easy(3, '2026-12-05')]).hardBefore).toBe(2);
        expect(ctx([easy(1, '2026-12-07'), hard(2, '2026-12-06')]).hardBefore).toBe(0);
    });
});
