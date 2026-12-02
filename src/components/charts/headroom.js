/**
 * Dominios con aire: la línea más alta no toca el borde superior de la gráfica (fix-graficas-tactiles).
 * Son funciones de módulo (referencia estable) que Recharts llama con `[mínimo, máximo]` de los datos.
 */
const UP = 0.12;
const DOWN = 0.05;

const span = (min, max) => (max - min) || Math.max(Math.abs(max), 1);

/** Eje normal (el máximo va arriba): 12 % de holgura sobre el máximo y 5 % bajo el mínimo. */
export const domainWithHeadroom = ([min, max]) => {
  const s = span(min, max);
  return [min - s * DOWN, max + s * UP];
};

/** Eje invertido (ritmo: el mínimo, lo más rápido, va arriba): la holgura grande va sobre el mínimo. */
export const domainWithHeadroomReversed = ([min, max]) => {
  const s = span(min, max);
  return [min - s * UP, max + s * DOWN];
};

/** Eje que arranca en 0 (carga): 12 % sobre el máximo, hasta la decena siguiente (sin marcas pegadas). */
export const domainFromZeroWithHeadroom = ([, max]) => [0, Math.max(10, Math.ceil((max * (1 + UP)) / 10) * 10)];
