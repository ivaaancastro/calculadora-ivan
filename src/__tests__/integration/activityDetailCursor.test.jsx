/** @vitest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ActivityDetailPage } from '../../components/pages/ActivityDetailPage';

// RF-C5 (PERF-1): mover el cursor por las gráficas no vuelve a pintar el mapa ni la página;
// solo el marcador del mapa y las lecturas de cada pista.
const counts = vi.hoisted(() => ({ map: 0, markers: [], lines: [], handlers: {} }));

vi.mock('react-leaflet', () => ({
    MapContainer: ({ children }) => {
        counts.map += 1;
        return <div data-testid="map">{children}</div>;
    },
    TileLayer: () => null,
    Polyline: ({ positions }) => {
        counts.lines.push(positions.length);
        return null;
    },
    CircleMarker: ({ center, radius }) => {
        if (radius === 5) counts.markers.push(center);
        return null;
    },
    useMap: () => counts.fakeMap,
}));
// Un mapa de mentira: un píxel por muestra en horizontal.
counts.fakeMap = {
    invalidateSize() {}, fitBounds() {},
    getContainer: () => document.createElement('div'),
    latLngToContainerPoint: ([lat]) => ({ x: Math.round((lat - 40) * 1000) * 100, y: 0 }),
    dragging: { moving: () => false, enable() {}, disable() {} },
    on: (name, fn) => { counts.handlers[name] = fn; },
    off() {},
};
vi.mock('recharts', () => {
    const Box = ({ children }) => <div>{children}</div>;
    const Nada = () => null;
    return {
        ResponsiveContainer: Box, AreaChart: Box, BarChart: Box, Bar: Box,
        Area: Nada, ReferenceLine: Nada, Cell: Nada, XAxis: Nada, YAxis: Nada, CartesianGrid: Nada, Tooltip: Nada,
    };
});

const N = 40;
const streams = {
    time: { data: Array.from({ length: N }, (_, i) => i * 10) },
    distance: { data: Array.from({ length: N }, (_, i) => i * 30) },
    altitude: { data: Array.from({ length: N }, (_, i) => 100 + i) },
    velocity_smooth: { data: Array.from({ length: N }, () => 3) },
    latlng: { data: Array.from({ length: N }, (_, i) => [40 + i / 1000, -3]) },
};
const activity = {
    id: 'c1', name: 'Rodaje', type: 'Carrera', date: '2025-03-01T08:00:00Z', distance: 1200,
    duration: 7, speed_avg: 3, map_polyline: 'poly', streams_data: streams,
};

/** Un ratón sobre las gráficas: jsdom no mide, así que la capa del trazado va de 0 a 390 px. */
const mouse = (el, type, clientX) => fireEvent(el, new MouseEvent(type, { bubbles: true, clientX, button: 0 }));

async function renderDetail() {
    const view = render(<ActivityDetailPage activity={activity} settings={{}} fetchStreams={vi.fn()} onBack={vi.fn()} onDelete={vi.fn()} />);
    const stack = await waitFor(() => view.container.querySelector('[data-detail="stack"]') || Promise.reject(new Error('sin gráficas')));
    stack.querySelector('[aria-hidden="true"].absolute').getBoundingClientRect = () => ({ left: 0, width: 390 });
    return { ...view, stack };
}

describe('detalle: cursor compartido (RF-C5)', () => {
    beforeEach(() => {
        counts.map = 0;
        counts.markers = [];
        counts.lines = [];
    });

    it('el hover mueve el marcador y las lecturas sin repintar el mapa', async () => {
        const { stack } = await renderDetail();
        const before = counts.map;
        expect(before).toBeGreaterThan(0);
        counts.markers = [];

        mouse(stack, 'pointermove', 20);
        await waitFor(() => expect(screen.getAllByText(/^102 m/).length).toBeGreaterThan(0));

        expect(counts.map).toBe(before);
        expect(counts.markers).toContainEqual(streams.latlng.data[2]);
    });

    it('arrastrar amplía el tramo, lo resume y lo resalta en el mapa; Escape lo restablece', async () => {
        const { stack, container } = await renderDetail();
        const before = counts.map;
        counts.lines = [];

        mouse(stack, 'pointerdown', 100);
        mouse(stack, 'pointermove', 200);
        mouse(stack, 'pointerup', 200);

        const segment = await waitFor(() => container.querySelector('[data-detail="segment"]') || Promise.reject(new Error('sin zoom')));
        expect(segment.textContent).toContain('0,30 km');
        expect(counts.lines).toContain(11);
        expect(counts.map).toBe(before);

        fireEvent.keyDown(stack, { key: 'Escape' });
        expect(container.querySelector('[data-detail="segment"]')).toBeNull();
    });

    it('un clic sin arrastre solo señala el punto; el teclado lo mueve', async () => {
        const { stack, container } = await renderDetail();
        mouse(stack, 'pointerdown', 20);
        mouse(stack, 'pointerup', 20);
        expect(screen.getByText(/^102 m/)).toBeTruthy();
        expect(container.querySelector('[data-detail="segment"]')).toBeNull();
        fireEvent.keyDown(stack, { key: 'ArrowRight' });
        expect(screen.getByText(/^103 m/)).toBeTruthy();
    });

    it('con Cmd, Ctrl o Alt las teclas son del navegador', async () => {
        const { stack, container } = await renderDetail();
        mouse(stack, 'pointerdown', 20);
        mouse(stack, 'pointerup', 20);
        for (const mod of ['metaKey', 'ctrlKey', 'altKey']) {
            for (const key of ['+', '-', 'ArrowLeft', 'ArrowRight']) {
                // true = nadie ha llamado a preventDefault.
                expect(fireEvent.keyDown(stack, { key, [mod]: true })).toBe(true);
            }
        }
        expect(screen.getByText(/^102 m/)).toBeTruthy();
        expect(container.querySelector('[data-detail="segment"]')).toBeNull();
    });

    it('fuera del tramo ampliado las cabeceras no muestran valores', async () => {
        const { stack, container } = await renderDetail();
        mouse(stack, 'pointerdown', 100);
        mouse(stack, 'pointermove', 200);
        mouse(stack, 'pointerup', 200);
        await waitFor(() => expect(container.querySelector('[data-detail="segment"]')).not.toBeNull());

        counts.handlers.click({ containerPoint: { x: 1500, y: 4 } });
        await waitFor(() => expect(screen.getAllByText(/^115 m/).length).toBeGreaterThan(0));
        counts.handlers.click({ containerPoint: { x: 3500, y: 4 } });
        await waitFor(() => expect(container.querySelector('[data-detail="readout"]')).toBeNull());
    });

    it('un toque en la ruta del mapa señala ese punto en las gráficas', async () => {
        await renderDetail();
        counts.handlers.click({ containerPoint: { x: 500, y: 4 } });
        await waitFor(() => expect(screen.getByText(/^105 m/)).toBeTruthy());
    });
});
