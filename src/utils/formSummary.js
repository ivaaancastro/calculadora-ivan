/**
 * Resumen narrativo del estado de forma (Fase Premium D2, spec premium-dashboard §3.3).
 * Reglas deterministas sobre CTL/ATL/TSB/ACWR; sin IA ni red. Los umbrales de TSB viven en
 * `formState.js` (fuente única, D3).
 */
import { FORM_STATES as STATES, formStateKey } from './formState';
import { acwrZone } from './load';

export { formStateKey };

/** La variación a 28 días y el ratio bajo ya tienen su sitio (`Delta` y tarjeta): la frase no los repite. */
export function buildFormSummary({ ctl = 0, tsb = 0, acwr = 0, rampRate = 0 } = {}) {
  const state = formStateKey({ ctl, tsb });
  const meta = STATES[state];
  if (state === 'insufficient') {
    return { state, label: meta.label, tone: meta.tone, sentence: `${meta.lead}.`, advice: meta.advice };
  }
  let risk = '';
  if (acwrZone(acwr).key === 'risk') risk = ' Ojo: la carga reciente supera con mucho a tu base.';
  else if (rampRate > 8) risk = ' La rampa semanal es alta: vigila la recuperación.';
  return {
    state,
    label: meta.label,
    tone: meta.tone,
    sentence: `${meta.lead}.${risk}`,
    advice: meta.advice,
  };
}
