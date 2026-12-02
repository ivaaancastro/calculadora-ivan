import { describe, it, expect } from 'vitest';
import { domainWithHeadroom, domainWithHeadroomReversed, domainFromZeroWithHeadroom } from '../../components/charts/headroom';

describe('headroom', () => {
  it('deja aire sobre el máximo', () => {
    const [lo, hi] = domainWithHeadroom([100, 200]);
    expect(hi).toBeCloseTo(212);
    expect(lo).toBeCloseTo(95);
  });
  it('en el eje invertido el aire va sobre el mínimo', () => {
    const [lo, hi] = domainWithHeadroomReversed([300, 400]);
    expect(lo).toBeCloseTo(288);
    expect(hi).toBeCloseTo(405);
  });
  it('una serie plana no colapsa', () => {
    const [lo, hi] = domainWithHeadroom([150, 150]);
    expect(hi).toBeGreaterThan(150);
    expect(lo).toBeLessThan(150);
  });
  it('la carga arranca en 0', () => {
    expect(domainFromZeroWithHeadroom([0, 80])).toEqual([0, 90])
    expect(domainFromZeroWithHeadroom([0, 63])).toEqual([0, 80]);
  });
});
