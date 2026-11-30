// Spec B6, RF-1: la sesión planificada se rotula en español.
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorkoutViewerModal } from '../../components/calendar/WorkoutViewerModal';
import { buildPlanPayload } from '../../utils/calendarEngine';
import { defaultPlanTitle, planName, planTypeLabel } from '../../utils/sport';

const view = (workout) => renderToStaticMarkup(
    <WorkoutViewerModal workout={{ date: '2026-06-17', duration: 60, descriptionObj: { blocks: [] }, ...workout }} onClose={() => {}} />,
);

describe('sesión planificada', () => {
    it.each([
        ['Run', 'Carrera', 'text-sport-run'],
        ['Ride', 'Ciclismo', 'text-sport-bike'],
        ['Swim', 'Natación', 'text-sport-swim'],
        ['WeightTraining', 'Fuerza', 'text-legacy-sport-strength-emerald'],
    ])('%s se titula y pinta en español', (type, label, accent) => {
        const html = view({ type });
        expect(html).toContain(`Entrenamiento de ${label}`);
        expect(html).toContain(accent);
        expect(html).not.toContain(`>${type}<`);
    });

    it('«Otro» no es fuerza', () => {
        expect(defaultPlanTitle('Workout')).toBe('Entrenamiento');
        expect(planTypeLabel('Workout')).toBe('Otro');
    });

    it('respeta el nombre y descarta el autogenerado antiguo', () => {
        expect(view({ type: 'Ride', name: 'Fondo' })).toContain('Fondo');
        expect(view({ type: 'Ride', name: 'Plan Ride' })).toContain('Entrenamiento de Ciclismo');
        expect(planName({ type: 'Ride', name: 'Plan de series' })).toBe('Plan de series');
    });

    it('guarda en español el título por defecto', () => {
        const payload = buildPlanPayload(new Date('2026-06-17T10:00:00Z'), { type: 'Run', name: '', tss: 40, duration: 30, blocks: [] });
        expect(payload.name).toBe('Entrenamiento de Carrera');
    });
});
