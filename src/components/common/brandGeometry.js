/**
 * Símbolo de Forma («A · Cuesta», B10): la única geometría. La usan `BrandMark` y
 * `scripts/brand-assets.mjs`, que genera los ficheros de `public/`.
 */

/** Rejilla de 64 × 64: cabeceras e iconos de app. */
export const MARK = {
  offset: 'translate(-1.5 -2)',
  stem: 'M17 22L50 13V24L28 30V52L17 55Z',
  arm: 'M28 34L45 29.4V39.4L28 44Z',
};

/** Rejilla de 16 × 16 ajustada a píxel (pestaña): el brazo corto va separado 1 px del fuste. */
export const FAVICON = {
  stem: 'M3 4L13 2V5L7 6.2V13L3 14Z',
  arm: 'M8 8L12 7.2V10.2L8 11Z',
};
