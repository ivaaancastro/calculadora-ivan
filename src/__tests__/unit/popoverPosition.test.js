import { describe, it, expect } from 'vitest';
import { popoverPosition, intersectRects } from '../../components/ui/popoverPosition.js';

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const area = rect(0, 60, 390, 684); // 390 × 844 menos cabecera y barra inferior
const panel = { width: 288, height: 100 };
const place = (anchor, extra = {}) => popoverPosition({ anchor, panel, area, ...extra });

describe('ui/popoverPosition', () => {
  it('encima del ancla y centrado cuando cabe', () => {
    expect(place(rect(180, 400, 24, 24))).toEqual({ side: 'top', left: 48, top: 292, maxHeight: 324, arrow: 144 });
  });

  it('debajo cuando no cabe encima', () => {
    const p = place(rect(180, 100, 24, 24));
    expect(p.side).toBe('bottom');
    expect(p.top).toBe(132);
  });

  it('se desplaza para dejar 8 px a cada borde y la flecha sigue al ancla', () => {
    const left = place(rect(4, 400, 24, 24));
    expect(left.left).toBe(8);
    expect(left.arrow).toBe(12);
    const right = place(rect(362, 400, 24, 24));
    expect(right.left).toBe(390 - 8 - 288);
    expect(right.arrow).toBe(288 - 12); // el ancla queda más allá: la flecha se para antes de la esquina
  });

  it('si no cabe en ningún lado usa el mayor y limita la altura', () => {
    const p = popoverPosition({ anchor: rect(180, 300, 24, 24), panel: { width: 288, height: 900 }, area });
    expect(p.side).toBe('bottom');
    expect(p.maxHeight).toBe(744 - 8 - 324 - 8);
    expect(p.top).toBe(332);
  });

  it('encima con altura limitada no invade la cabecera', () => {
    const p = popoverPosition({ anchor: rect(180, 600, 24, 24), panel: { width: 288, height: 900 }, area });
    expect(p.side).toBe('top');
    expect(p.top).toBe(68);
  });

  it('intersectRects devuelve null cuando no hay parte visible', () => {
    expect(intersectRects(rect(0, 0, 10, 10), rect(20, 20, 10, 10))).toBeNull();
    expect(intersectRects(rect(0, 0, 10, 10), rect(5, 5, 10, 10))).toEqual(rect(5, 5, 5, 5));
  });
});
