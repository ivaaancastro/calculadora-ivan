/** Colocación del popover (spec-popovers-info, RF3). Funciones puras sobre rectángulos de ventana. */
const GAP = 8; // entre el ancla y el panel
const MARGIN = 8; // entre el panel y los bordes del área
const ARROW_INSET = 12; // la flecha no llega a las esquinas redondeadas

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

/** Parte común de dos rectángulos, o `null` si no se tocan. */
export function intersectRects(a, b) {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right);
  const bottom = Math.min(a.bottom, b.bottom);
  if (right <= left || bottom <= top) return null;
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

/**
 * Encima del ancla si cabe; si no, debajo; si no cabe en ningún lado, en el mayor y con la altura
 * limitada. `area` es la zona de la ventana que el panel puede ocupar.
 * @returns {{side: 'top'|'bottom', left: number, top: number, maxHeight: number, arrow: number}}
 */
export function popoverPosition({ anchor, panel, area }) {
  const above = anchor.top - GAP - (area.top + MARGIN);
  const below = area.bottom - MARGIN - anchor.bottom - GAP;
  const side = panel.height <= above || (panel.height > below && above >= below) ? 'top' : 'bottom';
  const maxHeight = Math.max(0, side === 'top' ? above : below);
  const height = Math.min(panel.height, maxHeight);
  const center = anchor.left + anchor.width / 2;
  const left = clamp(center - panel.width / 2, area.left + MARGIN, area.right - MARGIN - panel.width);
  const top = side === 'top' ? anchor.top - GAP - height : anchor.bottom + GAP;
  return { side, left, top, maxHeight, arrow: clamp(center - left, ARROW_INSET, panel.width - ARROW_INSET) };
}
