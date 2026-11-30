import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChartTooltip } from '../../components/ui/ChartTooltip.jsx';
import { chartTooltipClass, chartTooltipStyle } from '../../components/ui/chartTooltipClasses.js';
import { getChartTheme } from '../../components/charts/chartTheme';

const classes = (s) => s.split(' ').sort();

describe('ui/ChartTooltip recetas', () => {
  it('todas las variantes comparten el marco y solo cambian la medida (D7)', () => {
    const common = 'pointer-events-none select-none z-tooltip';
    expect(classes(chartTooltipClass('glass'))).toEqual(classes(`${common} min-w-[140px]`));
    expect(classes(chartTooltipClass('dark'))).toEqual(classes(`${common} min-w-[90px]`));
    expect(classes(chartTooltipClass('dark-history'))).toEqual(classes(`${common} space-y-1.5 min-w-[150px]`));
    expect(chartTooltipClass('card')).toBe(common);
  });

  it('rechaza variantes que no existían', () => {
    expect(() => chartTooltipClass('light')).toThrow();
  });

  it('chartTooltipStyle fija el estilo del marco', () => {
    const ct = getChartTheme('light');
    expect(chartTooltipStyle(ct)).toEqual({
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
  });
});

describe('ui/ChartTooltip', () => {
  it('pinta solo el marco con su contenido, con el estilo del tema', () => {
    const dark = renderToStaticMarkup(<ChartTooltip variant="dark"><p>x</p></ChartTooltip>);
    expect(dark).toMatch(new RegExp(`^<div data-chart-tooltip="dark" style="[^"]*backdrop-filter:blur\\(20px\\)[^"]*" class="${chartTooltipClass('dark').replace(/[[\]]/g, '\\$&')}"><p>x</p></div>$`));
    const card = renderToStaticMarkup(<ChartTooltip variant="card" className="w-48">x</ChartTooltip>);
    expect(card).toContain(`class="${chartTooltipClass('card')} w-48"`);
  });
});
