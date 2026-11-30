import { describe, it, expect } from 'vitest';
import { weekStartKey, groupByWeek, summarizeActivities, weeklyHours } from '../../utils/activityGroups';

const act = (id, date, extra = {}) => ({ id, date, duration: 60, distance: 10000, tss: 50, ...extra });

describe('activityGroups', () => {
    it('el domingo pertenece a la semana que empieza el lunes anterior', () => {
        expect(weekStartKey('2026-03-01T12:00:00')).toBe('2026-02-23'); // domingo
        expect(weekStartKey('2026-03-02T12:00:00')).toBe('2026-03-02'); // lunes
    });

    it('cambio de año', () => {
        expect(weekStartKey('2026-01-01T12:00:00')).toBe('2025-12-29');
    });

    it('fecha inválida → null y se ignora al agrupar', () => {
        expect(weekStartKey('x')).toBeNull();
        expect(groupByWeek([act('a', 'x')])).toEqual([]);
    });

    it('agrupa de reciente a antigua y suma totales; sin semanas vacías', () => {
        const groups = groupByWeek([
            act('a', '2026-03-10T10:00:00'),
            act('b', '2026-03-11T10:00:00', { tss: 30, duration: 30 }),
            act('c', '2026-02-20T10:00:00'),
        ]);
        expect(groups.map((g) => g.key)).toEqual(['2026-03-09', '2026-02-16']);
        expect(groups[0].totals).toEqual({ count: 2, minutes: 90, meters: 20000, tss: 80 });
    });

    it('summarizeActivities tolera campos ausentes', () => {
        expect(summarizeActivities([{ id: 1 }])).toEqual({ count: 1, minutes: 0, meters: 0, tss: 0 });
        expect(summarizeActivities()).toEqual({ count: 0, minutes: 0, meters: 0, tss: 0 });
    });

    it('weeklyHours va de antigua a reciente y recorta a n', () => {
        const list = [act('a', '2026-03-10T10:00:00', { duration: 90 }), act('b', '2026-03-03T10:00:00', { duration: 30 }), act('c', '2026-02-24T10:00:00')];
        expect(weeklyHours(list, 2)).toEqual([0.5, 1.5]);
    });

    it('BUG-12: las semanas sin actividad cuentan como 0', () => {
        // Semanas del 23-feb (1 h), 2-mar (vacía), 9-mar (vacía) y 16-mar (2 h).
        const list = [act('a', '2026-03-17T10:00:00', { duration: 120 }), act('c', '2026-02-24T10:00:00')];
        expect(weeklyHours(list, 12)).toEqual([1, 0, 0, 2]);
        expect(weeklyHours(list, 3)).toEqual([0, 0, 2]);
        expect(weeklyHours([], 12)).toEqual([]);
    });

    it('BUG-7: una fecha YYYY-MM-DD se agrupa en su semana local', () => {
        expect(weekStartKey('2026-03-02')).toBe('2026-03-02');
        expect(weekStartKey('2026-03-01')).toBe('2026-02-23');
    });
});

import { sportOf, summarizeBySport } from '../../utils/activityGroups';

describe('deportes', () => {
    it('sportOf normaliza tipos en inglés y español', () => {
        expect(['Run', 'Carrera', 'Ride', 'Ciclismo', 'Swim', 'Natación', 'Gym', 'Fuerza', 'Walk', 'Yoga'].map(sportOf))
            .toEqual(['run', 'run', 'bike', 'bike', 'swim', 'swim', 'strength', 'strength', 'walk', 'other']);
    });
    it('summarizeBySport suma sesiones, minutos y metros por deporte, de más a menos tiempo', () => {
        const r = summarizeBySport([
            { type: 'Run', duration: 30, distance: 5000 }, { type: 'Ride', duration: 90, distance: 40000 }, { type: 'Ride', duration: 30, distance: 10000 },
        ]);
        expect(r).toEqual([
            { sport: 'bike', count: 2, minutes: 120, meters: 50000 },
            { sport: 'run', count: 1, minutes: 30, meters: 5000 },
        ]);
        expect(summarizeBySport([])).toEqual([]);
    });
    it('summarizeBySport deja tres deportes y junta el resto en «Otros», al final', () => {
        const r = summarizeBySport([
            { type: 'Yoga', duration: 500 }, { type: 'Ride', duration: 90 }, { type: 'Run', duration: 60 },
            { type: 'Swim', duration: 45, distance: 2000 }, { type: 'Walk', duration: 20, distance: 1500 },
        ]);
        expect(r.map((x) => x.sport)).toEqual(['bike', 'run', 'swim', 'other']);
        // Caminata y yoga en «Otros»: sin kilómetros.
        expect(r[3]).toEqual({ sport: 'other', count: 2, minutes: 520, meters: 0 });
    });
    it('«Otros» con dos deportes con km no los suma', () => {
        const r = summarizeBySport([
            { type: 'Ride', duration: 90 }, { type: 'Run', duration: 60 }, { type: 'WeightTraining', duration: 50 },
            { type: 'Swim', duration: 45, distance: 2000 }, { type: 'Walk', duration: 20, distance: 1500 },
        ]);
        expect(r[3]).toEqual({ sport: 'other', count: 2, minutes: 65, meters: 0 });
    });
    it('si sobra un solo deporte conserva su nombre y su distancia', () => {
        const r = summarizeBySport([
            { type: 'Ride', duration: 90 }, { type: 'Run', duration: 60 }, { type: 'WeightTraining', duration: 40 },
            { type: 'Swim', duration: 35, distance: 1600 },
        ]);
        expect(r.map((x) => x.sport)).toEqual(['bike', 'run', 'strength', 'swim']);
        expect(r[3].meters).toBe(1600);
    });
    it('el deporte «other» no suma km de tipos distintos', () => {
        const kayak = { type: 'Kayaking', duration: 60, distance: 8000 };
        expect(summarizeBySport([kayak, kayak])[0].meters).toBe(16000);
        expect(summarizeBySport([kayak, { type: 'AlpineSki', duration: 60, distance: 20000 }])[0].meters).toBe(0);
    });
});
