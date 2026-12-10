/** @vitest-environment jsdom */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnalysisSidebar } from '../../components/activity/detail/AnalysisSidebar';

vi.mock('../../components/activity/ActivityMap', () => ({ InteractiveMap: () => null }));

describe('AnalysisSidebar · Comentarios del entrenador', () => {
    const base = { showMap: false, activity: {}, streams: null, themeColor: '#000', activePayload: null };
    const te = { primaryBenefit: 'Mantenimiento', benefitColor: 'text-slate-500', aerobic: 1, anaerobic: 0, aerobicLabel: 'a', anaerobicLabel: 'b', description: 'd' };

    it('no pinta la tarjeta sin resumen', () => {
        render(<AnalysisSidebar {...base} trainingEffect={te} fitnessAnalysis={null} />);
        expect(screen.queryByText('Comentarios del entrenador')).toBeNull();
    });

    it('pinta el resumen y «Para mañana»', () => {
        render(<AnalysisSidebar {...base} trainingEffect={te} fitnessAnalysis={{ summary: 'Hola coach.', tomorrow: 'Para mañana: descansa.' }} />);
        expect(screen.getByText('Comentarios del entrenador')).toBeTruthy();
        expect(screen.getByText('Hola coach.')).toBeTruthy();
        expect(screen.getByText('Para mañana: descansa.')).toBeTruthy();
    });

    it('R6: el beneficio solo lo nombra el chip, no los medidores', () => {
        render(<AnalysisSidebar {...base} trainingEffect={{ ...te, aerobicLabel: 'Mantenimiento', anaerobicLabel: 'Ligero' }} fitnessAnalysis={null} />);
        expect(screen.getAllByText('Mantenimiento')).toHaveLength(1);
        expect(screen.getByText('Ligero')).toBeTruthy();
    });
});
