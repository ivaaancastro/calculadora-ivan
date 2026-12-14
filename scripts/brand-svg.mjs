/** SVG de la marca a partir de la geometría y de los tokens (sin Playwright: lo usan los tests). */
import { FAVICON, MARK } from '../src/components/common/brandGeometry.js';

/** Colores de `tokens.css`: la marca (`:root`) y los de la `og:image` (bloques `.dark`). */
export const brandColors = (css) => {
  const read = (selector, name) => {
    const blocks = css.match(new RegExp(`^\\${selector} \\{[^}]*\\}`, 'gm')) || [];
    const found = blocks.join('\n').match(new RegExp(`--${name}: (\\d+) (\\d+) (\\d+);`));
    if (!found) throw new Error(`Falta --${name} en ${selector}`);
    return `#${found.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
  };
  return {
    brand: read(':root', 'brand'),
    brandInk: read(':root', 'brand-ink'),
    accent: read(':root', 'brand-accent'),
    canvas: read('.dark', 'canvas'),
    ink: read('.dark', 'ink'),
    ink3: read('.dark', 'ink-3'),
    action: read('.dark', 'action'),
  };
};

/** Cuadro de la marca en la rejilla de 64. */
export const tileSvg = (C, mark = MARK, { size = 64, rx = 14, scale = 1 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">` +
  `<rect width="64" height="64" rx="${rx}" fill="${C.brand}"/>` +
  `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)"><g transform="${mark.offset}">` +
  `<path fill="${C.brandInk}" d="${mark.stem}"/><path fill="${C.accent}" d="${mark.arm}"/></g></g></svg>`;

/** `public/favicon.svg`: la versión ajustada a píxel, que es la que se ve en la pestaña. */
export const faviconSvg = (C) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">' +
  `<rect width="16" height="16" rx="3" fill="${C.brand}"/>` +
  `<path fill="${C.brandInk}" d="${FAVICON.stem}"/><path fill="${C.accent}" d="${FAVICON.arm}"/></svg>\n`;
