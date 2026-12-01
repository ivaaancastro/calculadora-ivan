/** @vitest-environment jsdom */
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useActivityMetrics } from '../../hooks/useActivityMetrics';
import { useFitnessAnalytics } from '../../hooks/useFitnessAnalytics';
import { getPowerProfileBenchmarks } from '../../utils/fitnessStatsEngine';
import { calculateActivityTSS } from '../../utils/tssEngine';

const settings = { weight: 70, bike: { ftp: 200 }, run: {} };
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const make = (pairs) => ({ time: { data: pairs.map((p) => p[0]) }, watts: { data: pairs.map((p) => p[1]) } });
const date = new Date().toISOString();
const act = (streams) => ({ id: 1, type: 'Ride', date, duration: 30, streams_data: streams });

const detail = (s) => renderHook(() => useActivityMetrics({ type: 'Ride', id: 'x', date }, s, settings)).result.current.proMetrics;
const peaks = (s) => Object.fromEntries(detail(s).powerCurve.map((p) => [p.label, p.value]));
const records = (s) => {
    const list = [act(s)];
    const { result } = renderHook(() => useFitnessAnalytics(list, settings, {}));
    return Object.fromEntries(result.current.analytics.curves.bike.pwr.map((p) => [p.name, p.value]));
};
const profile = (s) => Object.fromEntries(getPowerProfileBenchmarks([act(s)], settings).userPoints.map((p) => [p.label, p.power]));

describe('potencia por tiempo real (detalle, récords y perfil coinciden)', () => {
    it.each([1, 5, 30])('200 W durante una hora, una muestra cada %i s', (step) => {
        const s = make(seq(3600 / step + 1, (i) => [i * step, 200]));
        expect(detail(s)).toMatchObject({ avgWatts: 200, npWatts: 200, vi: 1, workKj: 720 });
        expect(Object.values(peaks(s))).toEqual(Array(7).fill(200));
        expect(records(s)).toMatchObject({ '1s': 200, '20m': 200, '1h': 200 });
        expect(profile(s)).toMatchObject({ '5s': 200, '20m': 200, '60m': 200 });
    });

    it('irregular: 20 min a 300 W cada 1 s y 20 min a 100 W cada 8 s', () => {
        const s = make([...seq(1200, (i) => [i, 300]), ...seq(150, (i) => [1199 + (i + 1) * 8, 100])]);
        const m = detail(s);
        expect(m.avgWatts).toBe(200);
        expect(m.npWatts).toBe(calculateActivityTSS(act(s), settings).np);
        expect(m.npWatts).toBeGreaterThan(245);
        expect(m.npWatts).toBeLessThan(260);
        expect(peaks(s)['20m']).toBe(300);
        expect(records(s)['40m']).toBe(200);
    });

    it('pausa de 10 min: no cuenta en el trabajo y vale 0 en los picos', () => {
        const s = make([...seq(600, (i) => [i, 250]), ...seq(600, (i) => [1200 + i, 250])]);
        expect(detail(s)).toMatchObject({ avgWatts: 250, npWatts: 250, workKj: 300 });
        expect(peaks(s)).toMatchObject({ '10m': 250, '20m': 125 });
        expect(records(s)['20m']).toBe(125);
        expect(profile(s)['20m']).toBe(125);
    });

    it('TSS: con grabación fina la pausa sigue contando 10 s', () => {
        const s = make([...seq(600, (i) => [i, 200]), ...seq(600, (i) => [1200 + i, 200])]);
        expect(calculateActivityTSS(act(s), settings).tss).toBe(Math.round((1209 * 200) / (200 * 36)));
    });

    it('TSS: una hora a FTP cada 30 s vale 100', () => {
        const s = make(seq(121, (i) => [i * 30, 200]));
        expect(calculateActivityTSS(act(s), settings).tss).toBe(100);
    });
});
