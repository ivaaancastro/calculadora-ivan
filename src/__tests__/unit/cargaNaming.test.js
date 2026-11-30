// Spec B7, RF-4: la cifra se llama «Carga»; «TSS» solo se explica en dos popovers.
import { describe, it, expect } from 'vitest';

const sources = import.meta.glob(['../../**/*.{js,jsx,ts,tsx}', '!../../__tests__/**'], { query: '?raw', import: 'default', eager: true });
const ALLOWED = { 'activityMetricDescriptions.js': 'La carga (TSS)', 'ActivityHeatmap.jsx': 'La carga (TSS)' };

// Quita comentarios (de bloque y de línea; `://` no abre comentario). Los identificadores como `plannedTSS` no cuentan.
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('«TSS» no es texto de interfaz', () => {
    it('recorre el código de la app', () => expect(Object.keys(sources).length).toBeGreaterThan(50));
    it('solo aparece en las dos explicaciones', () => {
        const found = Object.entries(sources).flatMap(([path, code]) => {
            const allowed = ALLOWED[path.split('/').pop()];
            const text = stripComments(code);
            return (allowed ? text.replace(allowed, '') : text)
                .split('\n').filter((l) => /\bTSS\b/.test(l)).map((l) => `${path}: ${l.trim()}`);
        });
        expect(found).toEqual([]);
    });
});
