import { describe, it, expect } from 'vitest';
import { readSportPresence, powerMeterState } from '../../utils/sportPresence';

const TODAY = '2026-11-30';
// Hoy es el día 1 de la ventana: el 90.º es el 2 de septiembre.
const DAY_90 = '2026-09-02';
const DAY_91 = '2026-09-01';
const act = (type, extra = {}, date = TODAY) => ({ id: extra.id ?? type, type, date: `${date}T08:00:00Z`, ...extra });
const read = (list) => readSportPresence(list, TODAY);
const watts = { watts: { data: [200] } };

describe('qué deportes se practican (spec-b7, RF-2)', () => {
    it.each(['Carrera', 'Run', 'TrailRun', 'VirtualRun'])('%s cuenta como correr', (type) => {
        expect(read([act(type)])).toMatchObject({ run: true, bike: false });
    });
    it.each(['Ciclismo', 'Ride', 'VirtualRide', 'EBikeRide', 'MountainBikeRide'])('%s cuenta como bici', (type) => {
        expect(read([act(type)])).toMatchObject({ run: false, bike: true });
    });
    it.each(['Caminata', 'Hike', 'Natación', 'Fuerza', 'Yoga', 'Kayaking', '', null])('%s no es correr ni bici', (type) => {
        expect(read([act(type, { watts_avg: 150 })])).toEqual({ run: false, bike: false, powerCandidates: [], cachedPower: false });
    });
    it('la ventana son 90 días contando hoy', () => {
        expect(read([act('Run', {}, DAY_90), act('Ride', { watts_avg: 200 }, DAY_90)])).toMatchObject({ run: true, bike: true, powerCandidates: ['Ride'] });
        expect(read([act('Run', {}, DAY_91), act('Ride', { watts_avg: 200 }, DAY_91)])).toEqual({ run: false, bike: false, powerCandidates: [], cachedPower: false });
    });
    it('una fecha ilegible no cuenta', () => {
        expect(read([{ id: 1, type: 'Run', date: 'ayer' }, { id: 2, type: 'Ride' }])).toMatchObject({ run: false, bike: false });
    });
    it('sin actividades no hay nada', () => {
        expect(read([])).toMatchObject({ run: false, bike: false });
        expect(read(undefined)).toMatchObject({ run: false, bike: false });
    });
});

describe('potenciómetro (spec-b7, RF-2)', () => {
    const state = (list, measured) => powerMeterState(read(list), measured);

    it('sin salidas con vatios es «no», sin preguntar', () => {
        expect(read([act('Ride'), act('Run', { watts_avg: 250 })]).powerCandidates).toEqual([]);
        expect(state([act('Ride'), act('Run', { watts_avg: 250, streams_data: watts })])).toBe('no');
    });
    it('con la serie de vatios en caché es «sí»', () => {
        expect(state([act('Ride', { watts_avg: 200, streams_data: watts })])).toBe('yes');
    });
    it('sin caché queda pendiente hasta que responde la consulta', () => {
        const list = [act('Ride', { watts_avg: 200 })];
        expect(state(list)).toBe('pending');
        expect(state(list, true)).toBe('yes');
        expect(state(list, false)).toBe('no');
    });
    it('streams sin vatios en caché no deciden por sí solos', () => {
        expect(state([act('Ride', { watts_avg: 200, streams_data: { time: { data: [0] } } })])).toBe('pending');
    });
});
