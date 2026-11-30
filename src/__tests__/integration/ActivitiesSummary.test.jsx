/** @vitest-environment jsdom */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ActivitiesSummary } from '../../components/dashboard/history/ActivitiesSummary';

describe('ActivitiesSummary', () => {
    // Sin animación del contador (useCountUp respeta `prefers-reduced-motion`): cifras finales al instante.
    beforeEach(() => { vi.stubGlobal('matchMedia', (q) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} })); });
    afterEach(() => { vi.unstubAllGlobals(); });

    const text = () => document.querySelector('[data-history="summary"]').textContent;

    it('pone el tiempo por delante, el desglose por deporte y la carga al final', () => {
        render(<ActivitiesSummary
            totals={{ count: 21, minutes: 860, meters: 294000, tss: 812 }}
            sports={[
                { sport: 'bike', count: 12, minutes: 550, meters: 246000 },
                { sport: 'run', count: 6, minutes: 270, meters: 48000 },
                { sport: 'strength', count: 3, minutes: 40, meters: 0 },
            ]}
            weekly={[10, 20, 30]}
        />);
        expect(screen.getByText('14h 20m')).toBeTruthy();
        expect(screen.getByText('21 sesiones')).toBeTruthy();
        expect(text()).toContain('Ciclismo 9h 10m · 246 km');
        expect(text()).toContain('Carrera 4h 30m · 48 km');
        expect(text()).toContain('Fuerza 40m');
        expect(text()).not.toContain('294');
        expect(text().indexOf('Carga 812')).toBeGreaterThan(text().indexOf('Fuerza'));
        expect(screen.getByText('Horas por semana')).toBeTruthy();
    });

    it('con un solo deporte no repite el desglose: solo su distancia', () => {
        render(<ActivitiesSummary totals={{ count: 1, minutes: 200, meters: 55000, tss: 0 }} sports={[{ sport: 'bike', count: 1, minutes: 200, meters: 55000 }]} />);
        expect(screen.getByText('55 km')).toBeTruthy();
        expect(screen.getByText('1 sesión')).toBeTruthy();
        expect(text()).not.toContain('Ciclismo');
        expect(text()).not.toContain('Carga');
    });

    it('no renderiza nada sin actividades', () => {
        const { container } = render(<ActivitiesSummary totals={{ count: 0, minutes: 0, meters: 0, tss: 0 }} />);
        expect(container.firstChild).toBeNull();
    });
});
