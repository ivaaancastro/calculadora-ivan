// @vitest-environment jsdom
// Spec B6, RF-1: la cadencia a pie es la misma en la cifra, las gráficas y las vueltas.
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { buildSeries, segmentStats } from '../../components/activity/detail/chartSeries';
import { useActivityMetrics } from '../../hooks/useActivityMetrics';

const N = 1500;
const all = (v) => ({ data: Array(N).fill(v) });
const streams = {
    time: { data: Array.from({ length: N }, (_, i) => i) },
    distance: { data: Array.from({ length: N }, (_, i) => i * 3) },
    velocity_smooth: all(3),
    heartrate: all(150),
    cadence: all(86),
    watts: all(200),
};
const settings = { bike: { ftp: 250 }, run: { thresholdPace: '4:30' } };

describe('cadencia', () => {
    it.each([['run', 'Run', 172], ['bike', 'Ride', 86]])('%s', (sport, type, expected) => {
        const { result } = renderHook(() => useActivityMetrics({ type }, streams, settings));
        const { cadenceAvg, autoLaps } = result.current.proMetrics;
        expect(cadenceAvg).toBe(expected);
        expect(autoLaps[0].cadAvg).toBe(expected);
        expect(buildSeries(streams, sport)[0].cadence).toBe(expected);
        expect(segmentStats(streams, null, sport).cadence.avg).toBe(expected);
    });

    it('las vueltas del dispositivo también se doblan a pie', () => {
        const laps = [{ moving_time: 300, distance: 1000, average_cadence: 85.6 }];
        const { result } = renderHook(() => useActivityMetrics({ type: 'Run' }, { ...streams, laps }, settings));
        expect(result.current.proMetrics.autoLaps[0].cadAvg).toBe(171);
    });

    it('las zonas de potencia van en español', () => {
        const { result } = renderHook(() => useActivityMetrics({ type: 'Ride' }, streams, settings));
        expect(result.current.exactPowerZoneAnalysis.map((z) => z.label)).toEqual([
            'Z1 Recuperación', 'Z2 Resistencia', 'Z3 Tempo', 'Z4 Umbral', 'Z5 VO₂max', 'Z6 Anaeróbico', 'Z7 Neuromuscular',
        ]);
    });
});
