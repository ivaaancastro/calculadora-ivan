/**
 * Heatmap de carga del Calendario (spec-b4-calendario-heatmap): TSS por día de las últimas
 * semanas, con meses, días, escala numérica y el detalle de cada día. SVG propio; color único de
 * la serie `tss` con 4 niveles de opacidad. El mapa entero es un control: se señala con el ratón,
 * se recorre arrastrando el dedo o con las flechas, y Escape cierra el detalle.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useChartTheme } from './useChartTheme';
import { chartFigureProps } from './chartA11y';
import { InfoPopover } from '../ui';
import { intersectRects, popoverPosition } from '../ui/popoverPosition';
import { buildHeatmap, dayTotals, LOAD_LEVEL_LABELS, LOAD_THRESHOLDS } from '../../utils/heatmapGrid';
import { activityDayKey, formatDayShort } from '../../utils/dates';
import { formatMinutes } from '../../utils/formatters';

const CELL = 16;
const STEP = CELL + 3;
const LEFT = 28; // columna de los días
const TOP = 18; // fila de los meses
const OPACITY = [0, 0.25, 0.45, 0.7, 1];
const WEEKDAY_ROWS = [['Lun', 0], ['Mié', 2], ['Vie', 4]];
const ARROWS = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, Home: -Infinity, End: Infinity };

/** «Sáb 13 jun · Carga 22» y, debajo, sesiones y tiempo. */
function dayDetail(cell) {
  const date = formatDayShort(cell.key, { capital: true });
  if (!cell.sessions) return { title: `${date} · Sin actividad`, text: '' };
  const tss = Math.round(cell.tss);
  const sessions = `${cell.sessions} ${cell.sessions === 1 ? 'sesión' : 'sesiones'}`;
  return {
    title: `${date} · ${tss > 0 ? `Carga ${tss}` : 'Sin carga'}`,
    text: cell.minutes > 0 ? `${sessions} · ${formatMinutes(cell.minutes)}` : sessions,
  };
}

const Explanation = ({ weeks }) => (
  <>
    <p>La carga (TSS) resume cada sesión según su duración e intensidad: una hora al umbral son 100.</p>
    <p className="mt-1.5">
      Cada cuadro es un día de las últimas {weeks} semanas; cuanto más intenso el color, más carga
      (cortes en {LOAD_THRESHOLDS.join(', ')}). Una sesión sin carga se pinta con el tono más claro.
    </p>
    <p className="mt-1.5">Un cuadro gris es un día sin actividad. Los días del mes usan la misma escala.</p>
  </>
);

/**
 * Zona de la ventana que el detalle puede ocupar: bajo la cabecera, sobre la barra inferior y
 * dentro de los contenedores que recortan lo que sobresale (la tarjeta del Calendario, el carrusel).
 */
function usableArea(el) {
  const nav = document.querySelector('nav.glass-nav')?.getBoundingClientRect();
  const dock = document.querySelector('[data-shell="dock"]')?.getBoundingClientRect();
  const top = Math.max(0, nav?.bottom ?? 0);
  const right = document.documentElement.clientWidth || window.innerWidth;
  const bottom = dock?.height ? dock.top : window.innerHeight;
  let area = { left: 0, top, right, bottom, width: right, height: bottom - top };
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(n);
    if ((overflowX || 'visible') !== 'visible' || (overflowY || 'visible') !== 'visible') {
      area = intersectRects(area, n.getBoundingClientRect()) ?? area;
    }
  }
  return area;
}

export function ActivityHeatmap({ activities, weeks = 16 }) {
  const ct = useChartTheme();
  const { cols, months, cells, total, days, lastIndex } = useMemo(() => {
    const byDate = {};
    (activities || []).forEach((a) => {
      const k = activityDayKey(a.date);
      (byDate[k] ||= []).push(a);
    });
    Object.keys(byDate).forEach((k) => { byDate[k] = dayTotals(byDate[k]); });
    const grid = buildHeatmap(byDate, new Date(), weeks);
    const flat = grid.cols.flat();
    return {
      ...grid,
      cells: flat,
      total: Math.round(flat.reduce((s, c) => s + c.tss, 0)),
      days: flat.filter((c) => c.sessions > 0).length,
      lastIndex: flat.findLastIndex((c) => !c.future), // hoy
    };
  }, [activities, weeks]);

  // `spoken`: el detalle se lee en voz alta (teclado o toque), no al pasar el ratón o arrastrar.
  const [{ index: selected, spoken }, setSelection] = useState({ index: null, spoken: false });
  const select = (index, spoken = false) => setSelection({ index, spoken });
  const rootRef = useRef(null);
  const svgRef = useRef(null);
  const tipRef = useRef(null);
  const cell = selected == null ? null : cells[selected];
  const detail = cell ? dayDetail(cell) : null;

  const width = LEFT + weeks * STEP - (STEP - CELL);
  const height = TOP + 7 * STEP - (STEP - CELL);

  /** Día bajo el puntero (el hueco entre cuadros cuenta como el anterior); null si es futuro. */
  const indexAt = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const scale = rect.width ? width / rect.width : 1;
    const clamp = (v, max) => Math.min(Math.max(Math.floor(v / STEP), 0), max);
    const col = clamp((e.clientX - rect.left) * scale - LEFT, weeks - 1);
    const row = clamp((e.clientY - rect.top) * scale - TOP, 6);
    const index = col * 7 + row;
    return index <= lastIndex ? index : null;
  };
  const press = (e) => select(indexAt(e), e.pointerType !== 'mouse');
  // Moverse dentro del mismo día no cambia nada: el toque recién anunciado se queda anunciado.
  const move = (e) => {
    const index = indexAt(e);
    if (index !== selected) select(index);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { select(null); return; }
    const step = ARROWS[e.key];
    if (step === undefined) return;
    e.preventDefault();
    if (!Number.isFinite(step)) { select(step < 0 ? 0 : lastIndex, true); return; }
    if (selected == null) { select(lastIndex, true); return; }
    // En un borde no se mueve: recortar el salto de semana cambiaría de día de la semana.
    const next = selected + step;
    if (next >= 0 && next <= lastIndex) select(next, true);
  };

  // Con el dedo el detalle se queda al levantarlo: lo cierra un toque fuera del mapa.
  useEffect(() => {
    if (selected == null) return undefined;
    const outside = (e) => { if (!svgRef.current?.contains(e.target)) setSelection({ index: null, spoken: false }); };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [selected]);

  // Colocar el detalle junto al cuadro, antes de pintar.
  useLayoutEffect(() => {
    const tip = tipRef.current;
    const mark = svgRef.current?.querySelector('[data-selected]');
    if (!tip || !mark) return;
    const origin = rootRef.current.getBoundingClientRect();
    const pos = popoverPosition({
      anchor: mark.getBoundingClientRect(),
      panel: { width: tip.offsetWidth, height: tip.offsetHeight },
      area: usableArea(rootRef.current),
    });
    tip.style.left = `${pos.left - origin.left}px`;
    tip.style.top = `${pos.top - origin.top}px`;
  }, [selected]);

  return (
    <div data-chart="heatmap" ref={rootRef} className="relative min-w-0" style={{ maxWidth: width }}>
      <div className="flex items-center gap-3 mb-2">
        <p className="text-2xs font-bold text-ink-4 uppercase tracking-[0.08em]">Carga diaria</p>
        <InfoPopover title="Carga diaria" label="Más información sobre la carga diaria" content={<Explanation weeks={weeks} />} />
      </div>
      <div
        role="group"
        tabIndex={0}
        // Arrastrar el dedo recorre los días: el carrusel móvil no debe cambiar de pestaña.
        data-no-swipe=""
        aria-label={`Días del mapa de carga, últimas ${weeks} semanas. Usa las flechas para recorrerlos.`}
        onKeyDown={onKeyDown}
        onBlur={() => select(null)}
        className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-bright"
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block max-w-full h-auto touch-pan-y select-none cursor-pointer"
          onPointerDown={press}
          onPointerMove={move}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') select(null); }}
          onPointerCancel={() => select(null)}
          {...chartFigureProps('Mapa de carga diaria', `Últimas ${weeks} semanas: ${days} días con actividad, carga total ${total}`)}
        >
          <g fontSize="11" className="fill-ink-4" aria-hidden="true">
            {/* En la última columna el nombre no cabe hacia la derecha: se alinea con su borde. */}
            {months.map((m) => (
              <text
                key={m.col}
                data-heat="month"
                x={LEFT + m.col * STEP + (m.col === weeks - 1 ? CELL : 0)}
                y={11}
                textAnchor={m.col === weeks - 1 ? 'end' : 'start'}
              >
                {m.label}
              </text>
            ))}
            {WEEKDAY_ROWS.map(([label, row]) => (
              <text key={label} data-heat="weekday" x={0} y={TOP + row * STEP + 12}>{label}</text>
            ))}
          </g>
          {cols.map((col, x) =>
            col.map((day, y) => {
              const index = x * 7 + y;
              const outline = index === selected ? 'stroke-ink' : index === lastIndex ? 'stroke-action' : null;
              return (
                <rect
                  key={day.key}
                  data-day={day.key}
                  data-level={day.level}
                  data-today={index === lastIndex ? 'true' : undefined}
                  data-selected={index === selected ? 'true' : undefined}
                  x={LEFT + x * STEP}
                  y={TOP + y * STEP}
                  width={CELL}
                  height={CELL}
                  rx="4"
                  fill={day.future ? 'none' : day.level ? ct.series.tss : ct.anatomy.gridSoft}
                  fillOpacity={day.level ? OPACITY[day.level] : 1}
                  stroke={day.future ? ct.anatomy.gridSoft : undefined}
                  strokeWidth={outline ? 2 : 1}
                  className={outline ?? undefined}
                />
              );
            }),
          )}
        </svg>
      </div>
      <ul data-chart="heatmap-legend" aria-label="Escala de carga" className="m-0 mt-2 p-0 list-none flex flex-wrap gap-x-3 gap-y-1 text-2xs text-ink-4 tabular-nums">
        {LOAD_LEVEL_LABELS.map((label, level) => (
          <li key={label} className="flex items-center gap-1">
            <span
              aria-hidden="true"
              className="inline-block w-2.5 h-2.5 rounded-[3px]"
              style={{ background: level ? ct.series.tss : ct.anatomy.gridSoft, opacity: level ? OPACITY[level] : 1 }}
            />
            {label}
          </li>
        ))}
      </ul>
      {detail && (
        <div
          ref={tipRef}
          data-heat="tooltip"
          aria-hidden="true"
          className="absolute left-0 top-0 z-20 w-max pointer-events-none rounded-lg border border-tooltip-dark-edge bg-tooltip-dark px-2.5 py-1.5 text-tooltip-dark-ink shadow-xl tabular-nums"
        >
          <div className="text-[12px] font-semibold">{detail.title}</div>
          {detail.text && <div className="text-[11px]">{detail.text}</div>}
        </div>
      )}
      <p className="sr-only" aria-live="polite">{detail && spoken ? [detail.title, detail.text].filter(Boolean).join('. ') : ''}</p>
    </div>
  );
}
