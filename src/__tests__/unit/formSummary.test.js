import { describe, it, expect } from 'vitest';
import { buildFormSummary, formStateKey } from '../../utils/formSummary';

describe('formStateKey', () => {
  it.each([
    [{ ctl: 0, tsb: 0 }, 'insufficient'],
    [{ ctl: 50, tsb: 30 }, 'transition'],
    [{ ctl: 50, tsb: 10 }, 'peak'],
    [{ ctl: 50, tsb: -5 }, 'productive'],
    [{ ctl: 50, tsb: -20 }, 'overload'],
    [{ ctl: 50, tsb: -40 }, 'critical'],
  ])('%j → %s', (input, expected) => expect(formStateKey(input)).toBe(expected));
});

describe('buildFormSummary', () => {
  it('sin carga explica qué falta', () => {
    const r = buildFormSummary({});
    expect(r.state).toBe('insufficient');
    expect(r.sentence).toMatch(/Aún no hay carga/);
  });
  it('la frase no repite la variación a 28 días (R1)', () => {
    const r = buildFormSummary({ ctl: 60, tsb: -3, loadTrend: 4.25 });
    expect(r.sentence).not.toMatch(/28 días|%/);
    expect(r.sentence.endsWith('.')).toBe(true);
    expect(r.tone).toBe('productive');
  });
  it('avisa de ratio alto y de rampa alta', () => {
    expect(buildFormSummary({ ctl: 60, tsb: -3, acwr: 1.7 }).sentence).toMatch(/Ojo/);
    expect(buildFormSummary({ ctl: 60, tsb: -3, acwr: 1, rampRate: 9 }).sentence).toMatch(/rampa/);
  });
  it('el ratio bajo solo lo dice su tarjeta (R2)', () => {
    expect(buildFormSummary({ ctl: 60, tsb: -3, acwr: 0.5 }).sentence).not.toMatch(/baja respecto|carga reciente/);
  });
});
