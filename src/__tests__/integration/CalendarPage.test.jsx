/** @vitest-environment jsdom */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CalendarPage } from '../../components/pages/CalendarPage';

vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }));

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
        expect(tip()).toBe('Lun 15 jun · 50 TSS1 sesión · 40m');
        fireEvent.keyDown(map, { key: 'ArrowUp' });
        expect(tip()).toBe('Dom 14 jun · Sin actividad');
        fireEvent.keyDown(map, { key: 'End' });
        fireEvent.keyDown(map, { key: 'ArrowDown' });
        expect(tip()).toMatch(/^Lun 15 jun/); // no pasa de hoy
        fireEvent.keyDown(map, { key: 'Escape' });
        expect(tip()).toBeUndefined();
        vi.useRealTimers();
    });
});
