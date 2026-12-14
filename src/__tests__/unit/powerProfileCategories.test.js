import { describe, it, expect } from 'vitest';
import { getPowerProfileBenchmarks } from '../../utils/fitnessStatsEngine';

describe('categorías del perfil de potencia', () => {
  it('están en español y en orden descendente', () => {
    const { references } = getPowerProfileBenchmarks([], { weight: 70 }, 250);
    expect(references.map((r) => r.category)).toEqual([
      'Clase mundial', 'Cat. 1 / Élite', 'Cat. 2', 'Cat. 3', 'Cat. 4', 'Cat. 5', 'Sin entrenar',
    ]);
  });
});
