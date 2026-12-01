/**
 * Resumen de Rendimiento: cifra protagonista, chip y KPI del héroe (Capa 6, PR 18, RF-D1).
 * Forma (TSB) es la del PMC y su chip, el de `formState`; Carga 7 d la acompaña. La frase y el
 * consejo viven en Inicio (B6, D4) y la VFC, en Salud (D5). Función pura sobre datos ya calculados.
 */
import { FORM_STATES, formStateKey } from './formState';
import { titled } from './glossary';

const signed = (n) => `${n > 0 ? '+' : ''}${n}`;

export function buildStatsNarrative({ metrics } = {}) {
    if (!metrics) return { figure: null, chip: null, kpis: [] };
    let figure = null;
    let chip = null;
    const key = formStateKey(metrics);
    if (key !== 'insufficient') {
        const state = FORM_STATES[key];
        figure = { label: titled('tsb'), value: signed(metrics.tsb), metric: 'tsb' };
        chip = { label: state.label, tone: state.tone };
    }
    const kpis = [{ id: 'load', metric: 'load7', label: 'Carga 7 d', value: metrics.load7, sub: 'Suma de los últimos 7 días' }];
    return { figure, chip, kpis };
}
