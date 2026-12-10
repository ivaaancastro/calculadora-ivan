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

describe('AnalysisSidebar · beneficio de la sesión', () => {
    const base = { showMap: false, activity: {}, streams: null, themeColor: '#000', activePayload: null };
    const te = { primaryBenefit: 'Capacidad anaeróbica', benefitId: 'anaerobic', benefitColor: 'text-purple-600', aerobic: 2.6, anaerobic: 3.1, aerobicLabel: 'Mejora', anaerobicLabel: 'Mejora', description: 'd', estimated: false, loadWarning: false };

    it('muestra los medidores en escala 0–5', () => {
        const { container } = render(<AnalysisSidebar {...base} trainingEffect={te} fitnessAnalysis={null} />);
        expect(container.querySelectorAll('[data-detail="meter"]')).toHaveLength(2);
        expect(screen.getAllByText('/ 5')).toHaveLength(2);
    });

    it('anaeróbico sin medir: «—» y el motivo', () => {
        render(<AnalysisSidebar {...base} trainingEffect={{ ...te, anaerobic: null, anaerobicLabel: null }} fitnessAnalysis={null} />);
        expect(screen.getByText('—')).toBeTruthy();
        expect(screen.getByText('Sin potencia ni ritmo')).toBeTruthy();
    });

    it('«Estimado» y «Carga muy alta» solo cuando corresponden', () => {
        const { container, rerender } = render(<AnalysisSidebar {...base} trainingEffect={te} fitnessAnalysis={null} />);
        expect(container.querySelector('[data-detail="notes"]')).toBeNull();
        rerender(<AnalysisSidebar {...base} trainingEffect={{ ...te, estimated: true, loadWarning: true }} fitnessAnalysis={null} />);
        expect(container.querySelector('[data-detail="estimated"]')).toBeTruthy();
        expect(container.querySelector('[data-detail="high-load"]')).toBeTruthy();
        expect(screen.getByText('Carga muy alta')).toBeTruthy();
        expect(screen.getByText('Estimado')).toBeTruthy();
    });

    it('fuerza: chip fijo y sin medidores', () => {
        const { container } = render(<AnalysisSidebar {...base} trainingEffect={{ ...te, primaryBenefit: 'Fuerza', benefitId: 'strength', aerobic: null, anaerobic: null, aerobicLabel: null, anaerobicLabel: null }} fitnessAnalysis={null} />);
        expect(screen.getByText('Fuerza')).toBeTruthy();
        expect(container.querySelector('[data-detail="meter"]')).toBeNull();
    });

    it('sin etiqueta: explica por qué y deja el coach', () => {
        render(<AnalysisSidebar {...base} trainingEffect={null} fitnessAnalysis={{ summary: 'Es demasiado corta para valorar su efecto.', tomorrow: '' }} />);
        expect(screen.getByText(/menos de 10 minutos/)).toBeTruthy();
        expect(screen.getByText(/demasiado corta/)).toBeTruthy();
    });

    it('sin etiqueta ni coach no pinta la tarjeta', () => {
        const { container } = render(<AnalysisSidebar {...base} trainingEffect={null} fitnessAnalysis={null} />);
        expect(container.firstChild).toBeNull();
    });
});
