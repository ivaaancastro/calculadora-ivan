// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';

// En jsdom no hay medidas: el contenedor da un tamaño fijo a cada gráfica.
vi.mock('recharts', async (importOriginal) => {
    const real = await importOriginal();
    const { cloneElement } = await import('react');
    return { ...real, ResponsiveContainer: ({ children }) => cloneElement(children, { width: 600, height: 200 }) };
});

const { EvolutionChart } = await import('../../components/dashboard/EvolutionChart.jsx');

const data = [-12, -4, 8, 14].map((tsb, i) => ({
    date: `2026-06-${10 + i}`, ctl: 40, atl: 40 - tsb, tsb, ctlRaw: 40, atlRaw: 40 - tsb,
}));
const ticks = (panel) => [...panel.querySelectorAll('.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value')].map((t) => t.textContent);

afterEach(cleanup);

describe('EvolutionChart (B6, D3)', () => {
    it('la Forma tiene panel propio con eje visible, línea 0 y banda óptima', () => {
        const { container } = render(<EvolutionChart data={data} />);
        const form = container.querySelector('[data-dash="panel-form"]');
        expect(ticks(form)).toEqual(['-20', '0', '20', '40']);
        expect(form.querySelector('.recharts-reference-line')).not.toBeNull();
        expect(form.querySelector('.recharts-reference-area')).not.toBeNull();
        expect(container.querySelector('[data-dash="tsb-caption"]').textContent).toContain('Óptima: de +5 a +25');
    });

    it('Fitness y Fatiga tienen su eje y las fechas se escriben una sola vez', () => {
        const { container } = render(<EvolutionChart data={data} />);
        const load = container.querySelector('[data-dash="panel-load"]');
        expect(ticks(load)[0]).toBe('0');
        expect(ticks(load).length).toBeGreaterThan(1);
        expect(load.querySelector('.recharts-xAxis')).toBeNull();
        expect(container.querySelectorAll('.recharts-xAxis')).toHaveLength(1);
    });
});
