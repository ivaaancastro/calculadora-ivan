/** @vitest-environment jsdom */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render as rtlRender, screen, fireEvent, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CalendarPage } from '../../components/pages/CalendarPage';
import { WorkoutViewerModal } from '../../components/calendar/WorkoutViewerModal';

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));
// Sin salidas en bici con vatios, la detección de potenciómetro no consulta nada.
vi.mock('../../supabase', () => ({ supabase: {} }));

const render = (ui) => rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider> });

const base = {
    activities: [{ id: 'a1', name: 'Rodaje', type: 'Run', date: new Date(2026, 5, 15, 8).toISOString(), tss: 50, duration: 40, distance: 8000 }],
    plannedWorkouts: [{ id: 'p1', name: 'Series', type: 'Run', date: new Date(2026, 5, 16, 8).toISOString(), tss: 70, duration: 50, description: JSON.stringify({ blocks: [] }) }],
    addPlannedWorkout: vi.fn(), updatePlannedWorkout: vi.fn(), deletePlannedWorkout: vi.fn(),
    settings: {}, pmcSeries: [],
};

beforeEach(() => sessionStorage.setItem('forma_calendar_date', new Date(2026, 5, 10).toISOString()));

describe('CalendarPage (vista de mes)', () => {
    it('muestra el mes, actividades y planes, y navega', () => {
        render(<CalendarPage {...base} />);
        expect(screen.getByText(/junio de 2026/i)).toBeTruthy();
        expect(screen.getAllByText(/Rodaje/).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/Series/).length).toBeGreaterThan(0);
        fireEvent.click(screen.getByLabelText('Mes siguiente'));
        expect(screen.getByText(/julio de 2026/i)).toBeTruthy();
    });
    it('abre el visor al pulsar un entreno planificado', () => {
        render(<CalendarPage {...base} />);
        fireEvent.click(screen.getAllByText(/Series/)[0]);
        expect(document.querySelector('[role="dialog"]')).toBeTruthy();
    });
    it('no tiene botón «Forma» y escribe el día junto a cada fecha', () => {
        render(<CalendarPage {...base} />);
        expect(screen.queryByRole('button', { name: /^forma$/i })).toBeNull();
        const dates = [...document.querySelectorAll('[data-cal="date"]')].map((el) => el.textContent);
        expect(dates).toContain('Sáb13');
    });
    it('recorre el mapa de carga con el teclado y Escape cierra el detalle', () => {
        vi.useFakeTimers({ now: new Date(2026, 5, 15, 12), toFake: ['Date'] });
        render(<CalendarPage {...base} />);
        const map = screen.getByRole('group', { name: /mapa de carga/i });
        const tip = () => document.querySelector('[data-heat="tooltip"]')?.textContent;
        fireEvent.keyDown(map, { key: 'ArrowUp' });
        expect(tip()).toBe('Lun 15 jun · Carga 501 sesión · 40m');
        fireEvent.keyDown(map, { key: 'ArrowUp' });
        expect(tip()).toBe('Dom 14 jun · Sin actividad');
        fireEvent.keyDown(map, { key: 'End' });
        fireEvent.keyDown(map, { key: 'ArrowDown' });
        expect(tip()).toMatch(/^Lun 15 jun/); // no pasa de hoy
        fireEvent.keyDown(map, { key: 'Escape' });
        expect(tip()).toBeUndefined();
        vi.useRealTimers();
    });
    it('en un borde del mapa, saltar de semana no cambia de día', () => {
        vi.useFakeTimers({ now: new Date(2026, 5, 17, 12), toFake: ['Date'] }); // miércoles
        render(<CalendarPage {...base} />);
        const map = screen.getByRole('group', { name: /mapa de carga/i });
        const tip = () => document.querySelector('[data-heat="tooltip"]').textContent;
        fireEvent.keyDown(map, { key: 'Home' }); // lunes de la primera semana
        fireEvent.keyDown(map, { key: 'ArrowDown' });
        const first = tip();
        expect(first).toMatch(/^Mar /);
        fireEvent.keyDown(map, { key: 'ArrowLeft' });
        expect(tip()).toBe(first);
        fireEvent.keyDown(map, { key: 'End' });
        fireEvent.keyDown(map, { key: 'ArrowUp' }); // martes de esta semana
        fireEvent.keyDown(map, { key: 'ArrowRight' });
        expect(tip()).toMatch(/^Mar 16 jun/);
        vi.useRealTimers();
    });
    it('anuncia el detalle con el teclado, no al pasar el ratón', () => {
        render(<CalendarPage {...base} />);
        const map = screen.getByRole('group', { name: /mapa de carga/i });
        const live = () => document.querySelector('[data-chart="heatmap"] [aria-live]').textContent;
        fireEvent.pointerMove(map.querySelector('svg'), { pointerType: 'mouse', clientX: 40, clientY: 30 });
        expect(document.querySelector('[data-heat="tooltip"]')).toBeTruthy();
        expect(live()).toBe('');
        fireEvent.keyDown(map, { key: 'End' });
        expect(live()).not.toBe('');
    });
});

describe('visor de entrenos: IF solo en bici con potenciómetro (spec-b7, D5)', () => {
    const plan = (type) => ({ type, date: new Date(2026, 5, 16, 8).toISOString(), duration: 50, tss: 70, descriptionObj: { blocks: [] } });
    it.each([['bike', true, true], ['bike', false, false], ['run', true, false]])('%s, potenciómetro %s', (type, hasPowerMeter, shown) => {
        rtlRender(<WorkoutViewerModal workout={plan(type)} hasPowerMeter={hasPowerMeter} onClose={vi.fn()} />);
        expect(screen.queryByText('IF') !== null).toBe(shown);
        cleanup();
    });
});
