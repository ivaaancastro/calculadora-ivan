import { describe, it, expect } from 'vitest';
import { projectionLabelText, tsbAxis } from '../../utils/pmcPoints';

describe('pmcPoints', () => {
    it('BUG-10: la etiqueta de proyección se abrevia u oculta si no cabe', () => {
        expect(projectionLabelText(120)).toBe('PROYECCIÓN');
        expect(projectionLabelText(40)).toBe('PROY.');
        expect(projectionLabelText(12)).toBeNull();
    });
});

describe('tsbAxis (B6, D3)', () => {
    const band = [5, 25];
    const axis = (...values) => tsbAxis(values.map((tsb) => ({ tsb })), band);

    it('siempre incluye el 0 y la banda óptima entera, sin datos también', () => {
        expect(axis()).toEqual({ domain: [0, 30], ticks: [0, 10, 20, 30] });
    });

    it('con la Forma negativa y positiva, marcas redondas que pasan por el 0', () => {
        expect(axis(-7, 26)).toEqual({ domain: [-10, 30], ticks: [-10, 0, 10, 20, 30] });
        expect(axis(-135, 8)).toEqual({ domain: [-150, 50], ticks: [-150, -100, -50, 0, 50] });
    });

    it('ignora huecos y no pasa de cinco marcas', () => {
        const { domain, ticks } = axis(null, undefined, -480, 320);
        expect(domain[0]).toBeLessThanOrEqual(-480);
        expect(domain[1]).toBeGreaterThanOrEqual(320);
        expect(ticks).toContain(0);
        expect(ticks.length).toBeLessThanOrEqual(5);
    });
});
