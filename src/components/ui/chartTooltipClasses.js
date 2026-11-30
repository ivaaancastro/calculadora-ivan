/**
 * Un solo marco para el tooltip de gráfica (spec-detalle-actividad, D7): colores de
 * `chartTooltipStyle` (claro u oscuro según el tema). La variante solo fija la medida; las filas
 * de cada tooltip se quedan en su archivo.
 */
const COMMON = 'pointer-events-none select-none z-tooltip';
const FRAME = {
  glass: 'min-w-[140px]',
  dark: 'min-w-[90px]',
  'dark-history': 'space-y-1.5 min-w-[150px]',
  card: '',
};

export function chartTooltipClass(variant) {
  const r = FRAME[variant];
  if (r === undefined) throw new Error(`ChartTooltip: variante desconocida "${variant}"`);
  return r ? `${COMMON} ${r}` : COMMON;
}

/**
 * Estilo del marco: lo usan `ChartTooltip` y el `contentStyle` del tooltip de Recharts.
 * Colores de `useChartTheme()`.
 */
export const chartTooltipStyle = (ct) => ({
  backgroundColor: ct.tooltip.bg,
  backdropFilter: 'blur(20px)',
  border: `1px solid ${ct.tooltip.edge}`,
  borderRadius: '12px',
  color: ct.tooltip.ink,
  fontSize: '11px',
  fontWeight: '600',
  padding: '10px 14px',
  zIndex: 1000,
  pointerEvents: 'none',
  boxShadow: 'var(--shadow-chart-tooltip)',
});
