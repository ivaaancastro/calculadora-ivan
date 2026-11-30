import { describe, it, expect } from 'vitest';
import { GLOSSARY, titled } from '../../utils/glossary';
import { buildMetricDefs } from '../../utils/activityMetricsBySport';

describe('utils/glossary', () => {
    it('cada concepto tiene nombre y explicación', () => {
        for (const e of Object.values(GLOSSARY)) {
            expect(e.name.trim()).toBeTruthy();
            expect(e.description.trim()).toBeTruthy();
        }
    });
    it('la sigla acompaña al nombre solo donde la hay', () => {
        expect(titled('ctl')).toBe('Fitness (CTL)');
        expect(titled('load')).toBe('Carga');
    });
    it('toda cifra del detalle toma su nombre y explicación del glosario', () => {
        const defs = Object.values(buildMetricDefs({}, {}, 'bike', { value: '30', unit: 'km/h', label: 'Velocidad media' }));
        for (const d of defs) {
            expect(GLOSSARY[d.metricId], d.id).toBeDefined();
            expect(d.label).toBe(GLOSSARY[d.metricId].name);
        }
    });
});

// Criterio de aceptación (spec-b6, §7): los nombres retirados no vuelven a la interfaz.
const sources = import.meta.glob(
    ['../../**/*.{js,jsx,ts,tsx}', '!../../__tests__/**', '!../../components/landing/**'],
    { query: '?raw', import: 'default', eager: true },
);
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const RETIRED = [
    /Coach Insights/, /\b(Recovery|Endurance|Neuromusc)\b(?!['\w])/, /\bRHR\b/, /Deep Sync/, /[Tt]elemetría/,
    /(?:\b[a-záéíóú]+ |["'>(])eFTP(?:[)"'<]| [a-záéíóú]+\b)/, /Fatiga Alta/, /Fatiga Parasimpática/, /Desentrenamiento/,
    /Sin Carga/, /Carga Extrema/, /Carga baja/, /Kcal totales/, /\bW Media\b/, /FC Media\b/, /Vel\. Media/, /fatiga crónica/i,
    /\bDrift['’]/, /\bbpm\b/, /SubUmbral/, /SupraUmbral|Superumbral/, /FC Mínima/, /FC [Rr]eposo/,
    /['"]Dashboard['"]/, /Impacto del/,
];

describe('nombres retirados', () => {
    it('recorre el código de la app', () => expect(Object.keys(sources).length).toBeGreaterThan(50));
    it('ninguno aparece como texto', () => {
        const found = Object.entries(sources).flatMap(([path, code]) => stripComments(code)
            .split('\n')
            .filter((line) => !/console\.\w+\(/.test(line) && RETIRED.some((re) => re.test(line)))
            .map((line) => `${path}: ${line.trim()}`));
        expect(found).toEqual([]);
    });
});
