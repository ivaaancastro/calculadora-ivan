import { describe, it, expect } from 'vitest';
import { activeSeconds, bestAverage, bestAverages, bestWindow, pauseThreshold, timeWeighted } from '../../utils/streamTime';

const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const every = (step, n) => seq(n, (i) => i * step);
const fill = (n, v) => Array(n).fill(v);

describe('pauseThreshold', () => {
    it('10 s con grabación fina y el doble de la mediana con grabación gruesa', () => {
        expect(pauseThreshold(every(1, 100))).toBe(10);
        expect(pauseThreshold(every(5, 100))).toBe(10);
        expect(pauseThreshold(every(30, 100))).toBe(60);
        expect(pauseThreshold([])).toBe(10);
        expect(pauseThreshold([0, 0, 1, 1, 2])).toBe(10);
    });
});

describe('bestAverage', () => {
    it('a 1 s: la mejor ventana de N muestras', () => {
        const watts = [...fill(60, 100), ...fill(60, 300), ...fill(60, 100)];
        const time = every(1, 180);
        expect(bestAverage(watts, time, 1)).toBe(300);
        expect(bestAverage(watts, time, 60)).toBe(300);
        expect(bestAverage(watts, time, 120)).toBe(200);
        expect(bestAverage(watts, time, 181)).toBe(0);
    });

    it.each([5, 30])('cada %i s: mide segundos, no muestras', (step) => {
        const n = 3600 / step + 1;
        const watts = fill(n, 200);
        const time = every(step, n);
        for (const secs of [1, 5, 60, 300, 1200, 3600]) expect(bestAverage(watts, time, secs)).toBe(200);
        expect(bestAverage(watts, time, 3700)).toBe(0);
    });

    it('muestreo irregular: pondera por tiempo', () => {
        const time = [...every(1, 1200), ...seq(150, (i) => 1199 + (i + 1) * 8)];
        const watts = [...fill(1200, 300), ...fill(150, 100)];
        expect(bestAverage(watts, time, 1200)).toBe(300);
        expect(bestAverage(watts, time, 2400)).toBeCloseTo(200, 5);
    });

    it('la pausa vale 0 en potencia y velocidad', () => {
        const time = [...every(1, 600), ...seq(600, (i) => 1200 + i)];
        const watts = fill(1200, 250);
        expect(bestAverage(watts, time, 600)).toBe(250);
        expect(bestAverage(watts, time, 1200)).toBeCloseTo((250 * 600) / 1200, 0);
    });

    it('en FC las paradas cortas no anulan el pico', () => {
        // 1 h a 165 ppm con tres huecos de 15 s.
        const time = seq(3601, (i) => i).filter((t) => ![900, 1800, 2700].some((s) => t >= s && t < s + 15));
        const hr = fill(time.length, 165);
        expect(bestAverages(hr, time, [3600, 1200, 900, 600], { hr: true })).toEqual([165, 165, 165, 165]);
    });

    it('en FC una pausa larga cuenta mientras quede un 90 % de la ventana con pulso', () => {
        const time = [...every(1, 600), ...seq(600, (i) => 1200 + i)];
        const hr = fill(1200, 150);
        // La mejor ventana toma 600 s seguidos y el resto cae en la pausa de 600 s.
        expect(bestAverage(hr, time, 666, { hr: true })).toBe(150);
        expect(bestAverage(hr, time, 667, { hr: true })).toBe(0);
        expect(bestAverage(hr, time, 1200, { hr: true })).toBe(0);
    });

    it('en FC la duración sigue siendo completa: 58 min no cuentan como 1 h', () => {
        expect(bestAverage(fill(3480, 165), every(1, 3480), 3600, { hr: true })).toBe(0);
    });

    it('muestras sin dato: 0 en potencia, fuera de la media en FC', () => {
        const time = every(1, 100);
        const data = seq(100, (i) => (i < 5 ? null : 150));
        expect(bestAverage(data, time, 100)).toBeCloseTo(142.5, 5);
        expect(bestAverage(data, time, 100, { hr: true })).toBe(150);
        // Con más del 10 % sin pulso no hay pico.
        expect(bestAverage(seq(100, (i) => (i < 20 ? 0 : 150)), time, 100, { hr: true })).toBe(0);
    });

    it('con FC acompañante devuelve la de la misma ventana y exige un 90 % con pulso', () => {
        const time = [...every(1, 100), ...seq(100, (i) => 500 + i)];
        const watts = [...fill(100, 100), ...fill(100, 300)];
        const hr = [...fill(100, 120), ...fill(100, 170)];
        expect(bestWindow(watts, time, 100, hr)).toEqual({ value: 300, hr: 170 });
        expect(bestWindow(watts, time, 150, hr)).toBeNull();
    });

    it('con FC acompañante, una parada corta no descarta la ventana', () => {
        // 100 s + 15 s de parada + 585 s: la potencia cuenta 0 en la parada; el pulso solo donde lo hay.
        const time = [...every(1, 100), ...seq(585, (i) => 115 + i)];
        const r = bestWindow(fill(685, 210), time, 700, fill(685, 160));
        expect(r.value).toBeCloseTo((210 * 685) / 700, 5);
        expect(r.hr).toBe(160);
    });

    it('tiempos repetidos, streams de distinta longitud y vacíos', () => {
        expect(bestAverage([100, 900, 100, 100], [0, 0, 1, 2], 3)).toBe(100);
        expect(bestAverage(fill(10, 100), every(1, 5), 5)).toBe(100);
        expect(bestAverage(fill(10, 100), every(1, 5), 6)).toBe(0);
        expect(bestAverage([], [], 1)).toBe(0);
        expect(bestAverage(null, null, 1)).toBe(0);
    });
});

describe('timeWeighted y activeSeconds', () => {
    it('media por tiempo y sin pausas', () => {
        const time = [...every(1, 600), ...seq(75, (i) => 1199 + (i + 1) * 8)];
        const watts = [...fill(600, 300), ...fill(75, 100)];
        // 600 s a 300 W, pausa, 1 s al reanudar y 74 intervalos de 8 s a 100 W.
        const r = timeWeighted(watts, time);
        expect(r.seconds).toBe(600 + 1 + 74 * 8);
        expect(r.total).toBe(600 * 300 + (1 + 74 * 8) * 100);
        expect(r.avg).toBeCloseTo(r.total / r.seconds, 8);
    });

    it('serie activa: la pausa se acorta al umbral', () => {
        expect(activeSeconds([100, 100, 100, 200], [0, 1, 2, 602])).toEqual([100, 100, 100, ...fill(10, 200)]);
        expect(activeSeconds([100, 200], [0, 30])).toEqual([100, ...fill(30, 200)]);
    });
});
