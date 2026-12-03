import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// P5 de B8a: la consulta de arranque no trae la polilínea ni columnas que ninguna pantalla lee.
describe('LIGHT_COLS de useActivitiesQuery', () => {
    const src = readFileSync('src/hooks/queries/useActivitiesQuery.ts', 'utf8');
    const block = src.match(/const LIGHT_COLS = \[([\s\S]*?)\]\.join/)[1];
    it.each(['map_polyline', 'description', 'notes', 'effort_perceived', 'created_at', 'streams_data'])(
        'no pide %s', (col) => expect(block).not.toContain(`'${col}'`),
    );
    it('mantiene las columnas que usan las listas', () => {
        for (const c of ['id', 'date', 'type', 'duration', 'distance', 'name', 'hr_avg', 'strava_id']) {
            expect(block).toContain(`'${c}'`);
        }
    });
});
