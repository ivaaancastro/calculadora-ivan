/** Texto de la etiqueta de la banda proyectada según su ancho en px (BUG-10): completo, abreviado o nada. */
export const projectionLabelText = (width) => {
    if (width >= 64) return 'PROYECCIÓN';
    if (width >= 32) return 'PROY.';
    return null;
};

const TSB_STEPS = [10, 20, 25, 50, 100, 200];

/**
 * Eje del panel de la Forma (B6, D3): siempre incluye el 0 y la banda óptima entera, con marcas
 * redondas (como mucho cinco) para que quepan en un panel bajo.
 */
export const tsbAxis = (data, band) => {
    const values = (data || []).map((d) => d.tsb).filter(Number.isFinite);
    const min = Math.min(0, ...values);
    const max = Math.max(band[1], ...values);
    const bounds = (step) => [Math.floor(min / step) * step || 0, Math.ceil(max / step) * step];
    const step = TSB_STEPS.find((s) => { const [lo, hi] = bounds(s); return (hi - lo) / s <= 4; }) ?? Math.ceil((max - min) / 2);
    const [lo, hi] = bounds(step);
    const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
    return { domain: [lo, hi], ticks };
};
