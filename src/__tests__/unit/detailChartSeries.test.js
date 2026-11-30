import { describe, it, expect } from 'vitest';
import {
    buildSeries, clampSegment, hasDistance, nearestIndex, peakPoints, pinchDomain, routeOf, segmentStats,
} from '../../components/activity/detail/chartSeries';
import { nearestOnRoute } from '../../components/activity/detail/routeNearest';
import { axisTicks } from '../../components/activity/detail/axisTicks';

const range = (n, fn) => ({ data: Array.from({ length: n }, (_, i) => fn(i)) });
// Una hora a 1 Hz, con un pico de potencia en una muestra que el muestreo se salta.
const streams = {
    time: range(3600, (i) => i),
    distance: range(3600, (i) => i * 5),
    velocity_smooth: range(3600, () => 5),
    heartrate: range(3600, (i) => (i === 1001 ? 188 : 140)),
    watts: range(3600, (i) => (i === 1003 ? 900 : 200)),
    altitude: range(3600, (i) => 600 + i / 100),
};

describe('detalle/chartSeries', () => {
    it('remuestrea el tramo desde los datos completos (RF14)', () => {
        const full = buildSeries(streams, 'bike');
        expect(full.length).toBeLessThanOrEqual(602);
        expect(full.at(-1).i).toBe(3599);
        const zoomed = buildSeries(streams, 'bike', { from: 1000, to: 1060 });
        expect(zoomed).toHaveLength(61);
        expect(zoomed[3]).toMatchObject({ i: 1003, rawTime: 1003, dist: 5015, watts: 900 });
    });

    it('anula las series que el deporte no usa', () => {
        expect(buildSeries(streams, 'run')[0].watts).toBeNull();
    });

    it('los picos salen de la serie completa, no de la muestreada', () => {
        const peaks = peakPoints(streams, 'bike');
        expect(peaks.watts).toMatchObject({ i: 1003, watts: 900 });
        expect(peaks.hr).toMatchObject({ i: 1001, hr: 188 });
        expect(peakPoints({ ...streams, watts: range(3600, () => 0) }, 'bike').watts).toBeNull();
        expect(peakPoints(streams, 'run').watts).toBeNull();
    });

    it('resume el tramo con medias ponderadas por tiempo', () => {
        const gaps = { time: { data: [0, 10, 11] }, watts: { data: [100, 100, 400] }, heartrate: { data: [120, 120, 180] } };
        const stats = segmentStats(gaps);
        expect(stats.duration).toBe(11);
        expect(stats.hr.avg).toBeCloseTo((120 + 1200 + 180) / 12);
        expect(stats.watts).toMatchObject({ min: 100, max: 400 });
        const part = segmentStats(streams, { from: 100, to: 160 });
        expect(part).toMatchObject({ duration: 60, distance: 300 });
        expect(part.speed.avg).toBe(18);
        expect(part.pace.avg).toBeCloseTo(3.33, 2);
    });

    it('amplía el tramo hasta 30 s y trata el recorrido entero como sin zoom', () => {
        const time = streams.time.data;
        expect(clampSegment(time, 105, 100)).toEqual({ from: 88, to: 118 });
        expect(clampSegment(time, 3599, 3598)).toEqual({ from: 3569, to: 3599 });
        expect(clampSegment(time, 0, 3599)).toBeNull();
    });

    it('busca la muestra más cercana dentro de los límites', () => {
        expect(nearestIndex([0, 10, 20, 30], 16)).toBe(2);
        expect(nearestIndex([0, 10, 20, 30], 14)).toBe(1);
        expect(nearestIndex([0, 10, 20, 30], 99, 0, 2)).toBe(2);
        expect(nearestIndex([0, 10, 20, 30], -5, 1, 3)).toBe(1);
    });

    it('el pellizco deja cada dedo sobre su dato (RF11)', () => {
        // Separar los dedos de 25–75 % a 0–100 % deja a la vista de 25 a 75.
        expect(pinchDomain([25, 75], [0, 1], [0, 100])).toEqual([25, 75]);
        // Juntarlos amplía sin salirse de los datos.
        expect(pinchDomain([25, 75], [0.45, 0.55], [0, 100])).toEqual([0, 100]);
        expect(pinchDomain([25, 75], [0.5, 0.5], [0, 100])).toBeNull();
        expect(pinchDomain([25, 75], [0.8, 0.2], [0, 100])).toBeNull();
    });

    it('solo ofrece distancia y sincronía con el mapa cuando los datos lo permiten', () => {
        expect(hasDistance(streams)).toBe(true);
        expect(hasDistance({ time: streams.time })).toBe(false);
        expect(routeOf(streams, 'bike')).toBeNull();
        const gps = { ...streams, latlng: range(3600, (i) => [40, -3 + i / 1e5]) };
        expect(routeOf(gps, 'bike').pointAt(7)).toMatchObject({ i: 7, latlng: [40, -3 + 7 / 1e5] });
    });
});

describe('detalle/nearestOnRoute (RF7)', () => {
    // Ida de x=0 a 100 y vuelta por el mismo sitio.
    const points = [...Array(11).keys(), ...[...Array(11).keys()].reverse()].map((k) => ({ x: k * 10, y: 0 }));
    const times = points.map((_, i) => i * 60);

    it('elige la pasada más próxima en el tiempo al punto anterior', () => {
        expect(nearestOnRoute(points, { x: 31, y: 2 }, { times, prevTime: 0 })).toBe(3);
        expect(nearestOnRoute(points, { x: 31, y: 2 }, { times, prevTime: 1200 })).toBe(18);
        expect(nearestOnRoute(points, { x: 31, y: 2 })).toBe(3);
    });

    it('ignora lo que queda lejos de la ruta', () => {
        expect(nearestOnRoute(points, { x: 30, y: 80 }, { maxDistance: 30 })).toBe(-1);
    });
});

describe('detalle/axisTicks', () => {
    it('marcas redondas en km y en tiempo', () => {
        expect(axisTicks([0, 27370], 'distance').map((t) => t.label)).toEqual(['0 km', '10 km', '20 km']);
        const time = axisTicks([0, 3599], 'time');
        expect(time.map((t) => t.value)).toEqual([0, 900, 1800, 2700]);
        expect(time[1].fraction).toBeCloseTo(900 / 3599);
        expect(axisTicks([5, 5], 'time')).toEqual([]);
    });
});
