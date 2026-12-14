/** @vitest-environment jsdom */

import React from 'react';
import { render, renderHook, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { HealthPage } from '../../components/pages/HealthPage';
import { useWellnessAnalytics } from '../../hooks/useWellnessAnalytics';

// Un día con carga 50 y recuperación 80, calculado con el hook real (sin simular las métricas).
const DAYS = Array.from({ length: 10 }, (_, i) => ({
    date: `2026-06-${String(i + 1).padStart(2, '0')}`, hrv: 60, rhr: 50, sleep: 7.5, readiness: 80,
}));
const data = { wellnessData: DAYS, loading: false, error: null, dailyTSS: new Map([['2026-06-10', 50]]) };
vi.mock('../../hooks/queries/useGarminWellnessQuery', () => ({ useGarminWellnessQuery: () => ({ data: false }) }));
vi.mock('../../hooks/useWellnessData', () => ({ useWellnessData: () => data }));
vi.mock('recharts', async () => {
    const R = await import('react');
    const Stub = ({ children }) => R.createElement('div', null, children);
    const actual = await vi.importActual('recharts');
    return Object.fromEntries(Object.keys(actual).map((name) => [name, Stub]));
});

describe('Salud - escala del esfuerzo del día', { timeout: 30000 }, () => {
    it('una carga de 50 es un esfuerzo moderado sobre 100 y no vacía el banco de energía', () => {
        render(<HealthPage activities={[]} settings={{}} />);
        expect(screen.getByRole('img', { name: /Esfuerzo del día.*37 de 100/ })).toBeTruthy();
        expect(screen.getByText('Moderado')).toBeTruthy();
        // 80 de recuperación − 37/100 × 80 de gasto = 50.
        expect(screen.getByRole('meter', { name: 'Banco de energía' }).getAttribute('aria-valuenow')).toBe('50');
    });

    it.each([[0, 0], [100000, 100]])('carga %i → esfuerzo %i', (load, score) => {
        const { result } = renderHook(() => useWellnessAnalytics({ ...data, dailyTSS: new Map([['2026-06-10', load]]) }));
        expect(result.current.wellnessMetrics.effort.score).toBe(score);
    });
});
