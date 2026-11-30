/** @vitest-environment jsdom */
import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { CalendarMonthView } from '../../components/calendar/CalendarMonthView';
import { buildCalendarGrid } from '../../utils/calendarEngine';

const grid = [buildCalendarGrid(2026, 5)[2]]; // 15–21 junio
const chip = (acts) => render(
    <CalendarMonthView activitiesByDate={{ '2026-06-15': acts }} calendarGrid={grid} fullPmcByDate={{}} />,
).container.querySelector('[data-cal="week-chip"]').textContent;

describe('chip semanal móvil', () => {
    const plan = { id: 'p', type: 'Run', name: 'Plan', tss: 300, duration: 60, isPlanned: true };

    it('con una sesión de carga 0 y plan, no pierde la carga planificada', () => {
        const text = chip([{ id: 'a', type: 'WeightTraining', name: 'Fuerza', tss: 0, duration: 40 }, plan]);
        expect(text).toContain('40m · Carga 0/300');
    });

    it('con sesión de carga 0 y sin plan, solo el tiempo', () => {
        const text = chip([{ id: 'a', type: 'WeightTraining', name: 'Fuerza', tss: 0, duration: 40 }]);
        expect(text).toContain('40m');
        expect(text).not.toContain('Carga');
    });
});
