/** @vitest-environment jsdom */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';

const db = vi.hoisted(() => ({ answer: { data: [], error: null }, calls: [] }));

vi.mock('../../supabase', () => {
    const query = {
        select: (...a) => { db.calls.push(['select', ...a]); return query; },
        eq: (...a) => { db.calls.push(['eq', ...a]); return query; },
        in: (...a) => { db.calls.push(['in', ...a]); return query; },
        or: (...a) => { db.calls.push(['or', ...a]); return query; },
        limit: async (...a) => { db.calls.push(['limit', ...a]); return db.answer; },
    };
    return {
        supabase: {
            auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
            from: (table) => { db.calls.push(['from', table]); return query; },
        },
    };
});
// El contenido de las tarjetas tiene sus pruebas: aquí solo importa cuáles salen.
vi.mock('../../hooks/useWellnessInfo', () => ({ useWellnessInfo: () => ({ wellnessMetrics: [] }) }));

import { useSportPresence } from '../../hooks/useSportPresence';
import { FitnessStatsPage } from '../../components/pages/FitnessStatsPage';

const today = new Date().toISOString();
const run = { id: 'r1', type: 'Run', date: today, duration: 40, distance: 8000 };
const ride = { id: 'b1', type: 'Ride', date: today, duration: 60, distance: 30000, watts_avg: 180 };

const wrapper = (path = '/stats') => ({ children }) => (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
    </QueryClientProvider>
);

beforeEach(() => {
    db.answer = { data: [], error: null };
    db.calls.length = 0;
    globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(cleanup);

describe('useSportPresence', () => {
    const renderPresence = (activities) => renderHook(() => useSportPresence(activities), { wrapper: wrapper() });

    it('sin salidas con vatios no consulta', () => {
        const { result } = renderPresence([run, { ...ride, watts_avg: 0 }]);
        expect(result.current).toEqual({ run: true, bike: true, powerMeter: 'no' });
        expect(db.calls).toEqual([]);
    });
    it('pide como mucho un id de las candidatas, sin descargar streams', async () => {
        const { result } = renderPresence([ride]);
        await waitFor(() => expect(result.current.powerMeter).toBe('no'));
        expect(db.calls).toEqual([
            ['from', 'activities'],
            ['select', 'id'],
            ['eq', 'user_id', 'u1'],
            ['in', 'id', ['b1']],
            ['or', 'streams_data.is.null,streams_data->watts.not.is.null'],
            ['limit', 1],
        ]);
    });
    it('con respuesta, hay potenciómetro', async () => {
        db.answer = { data: [{ id: 'b1' }], error: null };
        const { result } = renderPresence([ride]);
        await waitFor(() => expect(result.current.powerMeter).toBe('yes'));
    });
    it('si la consulta falla sigue pendiente (visible)', async () => {
        db.answer = { data: null, error: new Error('sin red') };
        const { result } = renderPresence([ride]);
        await waitFor(() => expect(db.calls.length).toBeGreaterThan(0));
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(result.current.powerMeter).toBe('pending');
    });
});

describe('Rendimiento según deportes (spec-b7, RF-3)', () => {
    const Spy = () => <output data-testid="search">{useLocation().search}</output>;
    const search = () => screen.getByTestId('search').textContent;
    const open = (activities, path = '/stats') => render(
        <><FitnessStatsPage activities={activities} settings={{ bike: { ftp: 250 }, run: { thresholdPace: '4:30' }, weight: 70 }} /><Spy /></>,
        { wrapper: wrapper(path) },
    );
    const tabs = () => screen.getAllByRole('tab').map((t) => t.textContent);
    const cards = () => [...document.querySelectorAll('[data-stats="panel"] [data-card]')].map((c) => c.dataset.card);

    it('solo carrera: sin Potencia, FTP ni W/kg', () => {
        open([run]);
        expect(tabs()).toEqual(['Carga', 'Carrera', 'Volumen']);
        expect(cards()).toEqual(['balance', 'thresholds']);
        expect(screen.queryByText('FTP bici')).toBeNull();
        expect(screen.queryByText('W/kg')).toBeNull();
        expect(screen.getByText('Ritmo umbral')).toBeTruthy();
    });
    it('bici sin potenciómetro: récords y VO₂max al final de Carga, sin curva de potencia', async () => {
        open([ride]);
        await waitFor(() => expect(tabs()).toEqual(['Carga', 'Volumen']));
        expect(cards()).toEqual(['balance', 'thresholds', 'vo2', 'mmp']);
        expect(screen.queryByRole('button', { name: 'Potencia' })).toBeNull();
        expect(screen.queryByText('Ritmo umbral')).toBeNull();
    });
    it('con potenciómetro: Potencia lleva VO₂max y récords de bici', async () => {
        db.answer = { data: [{ id: 'b1' }], error: null };
        open([ride, run], '/stats?tab=potencia');
        expect(tabs()).toEqual(['Carga', 'Potencia', 'Carrera', 'Volumen']);
        expect(cards()).toEqual(expect.arrayContaining(['vo2', 'mmp']));
        expect(screen.getByText('VO₂max ciclismo')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Potencia' })).toBeTruthy();
    });
    it.each([['potencia', [run]], ['carrera', [{ ...ride, watts_avg: 0 }]]])('el enlace a «%s» oculta muestra Carga y limpia la URL', async (tab, list) => {
        open(list, `/stats?tab=${tab}`);
        await waitFor(() => expect(search()).toBe(''));
        expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Carga');
    });
    it('un «no» confirmado estando en Potencia vuelve a Carga', async () => {
        open([ride], '/stats?tab=potencia');
        expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Potencia');
        await waitFor(() => expect(search()).toBe(''));
    });
    it('en otra ruta no toca la URL', () => {
        open([run], '/history?tab=potencia');
        expect(search()).toBe('?tab=potencia');
    });
});
