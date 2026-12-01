/** @vitest-environment jsdom */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ActivityDetailPage } from '../../components/pages/ActivityDetailPage';

// Leaflet y Recharts necesitan layout real: se sustituyen por marcadores.
vi.mock('../../components/activity/ActivityMap', () => ({
    InteractiveMap: () => <div data-testid="map" />,
}));
vi.mock('recharts', () => {
    const Box = ({ children }) => <div>{children}</div>;
    const Nada = () => null;
    return {
        ResponsiveContainer: Box, AreaChart: Box, 
        Area: Nada, ReferenceLine: Nada, XAxis: Nada, YAxis: Nada, CartesianGrid: Nada, Tooltip: Nada,
    };
});

const activity = {
    id: 'a1',
    name: 'Rodaje suave',
    type: 'Carrera',
    date: '2025-03-01T08:00:00Z',
    distance: 10000,
    duration: 55,
    elevation_gain: 80,
    tss: 60,
    hr_avg: 145,
    speed_avg: 3.03,
    map_polyline: 'encoded-polyline',
    streams_data: null,
};

describe('ActivityDetailPage (humo)', () => {
    it('renderiza cabecera y recorre las tres pestañas', async () => {
        const user = userEvent.setup();
        const onBack = vi.fn();
        const onDelete = vi.fn().mockResolvedValue(true);
        render(<ActivityDetailPage activity={activity} settings={{}} fetchStreams={vi.fn()} onBack={onBack} onDelete={onDelete} />);

        expect(screen.getAllByText('Rodaje suave').length).toBeGreaterThan(0);
        expect(screen.getByText('Sin datos de análisis')).toBeTruthy();

        await user.click(screen.getAllByRole('button', { name: 'Mapa' })[0]);
        expect(screen.getByText('Ruta Detallada')).toBeTruthy();

        await user.click(screen.getAllByRole('button', { name: 'Intervalos' })[0]);
        expect(screen.getByRole('heading', { name: 'Intervalos' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Detalle' })).toBeNull();

        await user.click(screen.getAllByTitle('Eliminar actividad')[0]);
        expect(onDelete).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(onDelete).toHaveBeenCalledWith('a1'));
        expect(onBack).toHaveBeenCalledTimes(1);
        await user.click(screen.getAllByTitle('Volver')[0]);
        expect(onBack).toHaveBeenCalledTimes(2);
    });

    it('la fecha lleva el día abreviado', () => {
        render(<ActivityDetailPage activity={activity} settings={{}} fetchStreams={vi.fn()} onBack={vi.fn()} />);
        expect(screen.getByText('Sáb 1 mar 2025')).toBeTruthy();
    });

    it('con telemetría: gráficas, zonas, picos y valoración en ese orden, sin repetidos ni ceros', () => {
        const n = 400;
        const seq = (f) => ({ data: Array.from({ length: n }, (_, i) => f(i)) });
        const streams_data = {
            time: seq((i) => i), heartrate: seq((i) => 130 + (i % 30)), watts: seq(() => 200),
            distance: seq((i) => i * 8), altitude: seq((i) => (i < 200 ? i * 0.5 : 100 - (i - 200) * 0.5)),
            velocity_smooth: seq(() => 8), cadence: seq(() => 85),
        };
        const zones = [{ min: 0, max: 135 }, { min: 136, max: 150 }, { min: 151, max: 190 }];
        const { container } = render(<ActivityDetailPage activity={{ ...activity, type: 'Ciclismo', streams_data }} settings={{ bike: { zones, ftp: 250 } }} fetchStreams={vi.fn()} onBack={vi.fn()} />);

        const blocks = [...container.querySelectorAll('[data-detail]')]
            .map((el) => el.getAttribute('data-detail'))
            .filter((d) => ['hero', 'map', 'charts', 'zones', 'power-peaks', 'climbs', 'sidebar'].includes(d));
        expect(blocks).toEqual(['hero', 'map', 'charts', 'zones', 'power-peaks', 'climbs', 'sidebar']);
        expect(screen.getAllByText('VI')).toHaveLength(1);
        // 400 s de grabación: no hay picos de 10 ni de 20 minutos.
        expect(screen.getByText('5m')).toBeTruthy();
        expect(screen.queryByText('10m')).toBeNull();
        for (const gone of ['Métricas de Eficiencia', 'Perfil Metabólico Estimado', 'FC Máxima']) expect(screen.queryByText(gone)).toBeNull();
    });

    it('una zona sin tiempo no se ofrece y la tarjeta muestra las que sí tienen', () => {
        const seq = (v) => ({ data: Array.from({ length: 100 }, (_, i) => (typeof v === 'function' ? v(i) : v)) });
        const streams_data = { time: seq((i) => i), heartrate: seq(0), watts: seq(200) };
        const zones = [{ min: 0, max: 135 }, { min: 136, max: 190 }];
        const { container } = render(<ActivityDetailPage activity={{ ...activity, type: 'Ciclismo', streams_data }} settings={{ bike: { zones, ftp: 250 } }} fetchStreams={vi.fn()} onBack={vi.fn()} />);
        expect(container.querySelector('[data-detail="zones"]').textContent).toContain('Z2 Resistencia');
        expect(screen.queryByRole('button', { name: 'FC' })).toBeNull();
    });

    it('no renderiza nada sin actividad', () => {
        const { container } = render(<ActivityDetailPage activity={null} settings={{}} />);
        expect(container.firstChild).toBeNull();
    });
});
