/**
 * Geometría y escala del heatmap de carga (spec-b4-calendario-heatmap): últimas `weeks` semanas
 * (lunes a domingo) hasta la semana de `today`. La misma escala tiñe los días del mes.
 */
import { toDateKey, formatDayShort } from './dates';

/** Cortes fijos de los niveles 2, 3 y 4, en TSS del día: un color significa siempre lo mismo. */
export const LOAD_THRESHOLDS = [50, 100, 150];

/** Texto de la leyenda, del nivel 0 al 4. */
export const LOAD_LEVEL_LABELS = [
  'Sin sesión',
  `1–${LOAD_THRESHOLDS[0] - 1}`,
  `${LOAD_THRESHOLDS[0]}–${LOAD_THRESHOLDS[1] - 1}`,
  `${LOAD_THRESHOLDS[1]}–${LOAD_THRESHOLDS[2] - 1}`,
  `${LOAD_THRESHOLDS[2]} o más`,
];

/** Nivel 0–4 de un día. Con sesión pero sin TSS es nivel 1; se compara el TSS redondeado. */
export function loadLevel(tss, hasSession = false) {
  const value = Math.round(Number(tss) || 0);
  if (value <= 0) return hasSession || tss > 0 ? 1 : 0;
  return 1 + LOAD_THRESHOLDS.filter((t) => value >= t).length;
}

/** TSS, sesiones y minutos realizados de una lista de actividades (los planes no cuentan). */
export function dayTotals(activities) {
  return (activities || []).reduce(
    (sum, a) => (a.isPlanned
      ? sum
      : {
          tss: sum.tss + (a.tss > 0 ? a.tss : 0),
          sessions: sum.sessions + 1,
          minutes: sum.minutes + (a.duration > 0 ? a.duration : 0),
        }),
    { tss: 0, sessions: 0, minutes: 0 },
  );
}

/** Mes de cada columna que empieza uno; la primera se etiqueta si el siguiente queda lejos. */
function monthLabels(cols) {
  const month = (key) => {
    const name = formatDayShort(key).split(' ')[2];
    return name.charAt(0).toUpperCase() + name.slice(1);
  };
  const labels = [];
  cols.forEach((col, i) => {
    const first = col.find((cell) => cell.key.endsWith('-01') && !cell.future);
    if (first) labels.push({ col: i, label: month(first.key) });
  });
  if (cols.length && (!labels.length || labels[0].col >= 3)) labels.unshift({ col: 0, label: month(cols[0][0].key) });
  return labels;
}

/**
 * `byDate` = { 'YYYY-MM-DD': { tss, sessions, minutes } }. Devuelve columnas de 7 celdas
 * ({ key, tss, sessions, minutes, level, future }) y las etiquetas de mes.
 */
export function buildHeatmap(byDate, today = new Date(), weeks = 16) {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dow = (end.getDay() + 6) % 7; // lunes = 0
  const start = new Date(end);
  start.setDate(end.getDate() - dow - (weeks - 1) * 7);
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + w * 7 + d);
      const key = toDateKey(day);
      const future = day > end;
      const totals = (!future && byDate[key]) || { tss: 0, sessions: 0, minutes: 0 };
      col.push({ key, ...totals, future, level: loadLevel(totals.tss, totals.sessions > 0) });
    }
    cols.push(col);
  }
  return { cols, months: monthLabels(cols) };
}
