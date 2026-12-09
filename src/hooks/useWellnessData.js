import { useMemo } from 'react';
import { useWellnessQuery } from './queries/useWellnessQuery';
import { toDateKey } from '../utils/dates';
import { loadByDay } from '../utils/load';

// ── Simulador de bienestar ────────────────────────────────────────────────────
/**
 * Genera 181 días de datos de wellness simulados basándose en el historial de TSS.
 * Se llama como función pura (fuera del hook) para garantizar que `Math.random()`
 * sólo se ejecuta una vez por fetch y no en re-renders.
 *
 * @param {object}          settings  - Settings del usuario (fcReposo, weight)
 * @param {Map<string,number>} dailyTSS - Mapa fecha → TSS diario total
 * @returns {object[]} - Array de objetos de wellness simulados
 */
function buildSimulatedWellness(settings, dailyTSS) {
  const simData    = [];
  const baseHrv    = 65;
  const baseSleep  = 7.5;
  const baseRhr    = settings?.fcReposo || 50;
  const baseWeight = settings?.weight   || 70;
  const today      = new Date();

  for (let i = 180; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr  = toDateKey(d);

    const prevDate = new Date(d);
    prevDate.setDate(d.getDate() - 1);
    const yesterdayTSS = dailyTSS.get(toDateKey(prevDate)) || 0;

    const fatigueImpact    = Math.min(yesterdayTSS / 150, 1);
    const rndHrv           = (Math.random() * 10)  - 5;
    const rndSleep         = (Math.random() * 1.5) - 0.75;
    const rndStress        = Math.random() * 20    - 10;
    const dateObj          = new Date(dateStr + 'T00:00:00');
    const dateLabel        = !isNaN(dateObj)
      ? dateObj.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
      : dateStr;

    const simSleep      = Math.max(4, Number((baseSleep - fatigueImpact * 1.5 + rndSleep).toFixed(1)));
    const simSleepScore = Math.min(100, Math.round((simSleep / 8) * 100));
    const simStress     = Math.min(100, Math.max(0, Math.round(20 + fatigueImpact * 50 + rndStress)));
    const simSoreness   = Math.round(fatigueImpact * 3);
    const simHrv        = Math.max(20, Math.round(baseHrv - baseHrv * 0.2 * Math.max(0, fatigueImpact) + rndHrv));

    simData.push({
      date:        dateStr,
      dateLabel,
      hrv:         simHrv,
      hrvSdnn:     null,
      sleep:       simSleep,
      sleepScore:  simSleepScore,
      rhr:         Math.round(baseRhr + fatigueImpact * 5 - rndHrv * 0.2),
      weight:      baseWeight,
      bodyFat:     null,
      vo2max:      null,
      readiness:   null,
      ctl:         null,
      atl:         null,
      steps:       null,
      spo2:        null,
      respiration: null,
      stress:      simStress,
      soreness:    simSoreness,
      isSimulated: true,
      source:      'simulated',
    });
  }

  return simData;
}

/** Fila de BD → modelo de bienestar. Las columnas sin lector salen `null`. */
function mapRow(d) {
  const dateObj = new Date(d.date + 'T00:00:00');
  return {
    date:        d.date,
    dateLabel:   !isNaN(dateObj)
      ? dateObj.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
      : d.date,
    hrv:         d.hrv         ?? null,
    hrvSdnn:     null,
    sleep:       d.sleep_secs ? Number((d.sleep_secs / 3600).toFixed(1)) : null,
    sleepScore:  d.sleep_score ?? null,
    rhr:         d.resting_hr  ?? null,
    weight:      d.weight      ?? null,
    bodyFat:     null,
    vo2max:      d.vo2max      ?? null,
    readiness:   d.readiness   ?? null,  // Readiness nativo de Intervals.icu
    ctl:         d.ctl         ?? null,
    atl:         d.atl         ?? null,
    steps:       d.steps       ?? null,
    spo2:        d.spo2        ?? null,
    respiration: null,
    stress:      null,
    soreness:    null,
    isSimulated: false,
    source:      'intervals',
  };
}

/**
 * useWellnessData — Datos de bienestar.
 *
 *  1. Supabase (`wellness_data`, sincronizado desde Intervals.icu) vía la consulta
 *     compartida `useWellnessQuery` (una sola petición para toda la app).
 *  2. Simulador, si no hay filas (se recalcula con el historial de TSS).
 *
 * Devuelve wellnessData, loading, error y dailyTSS.
 */
export function useWellnessData({ activities, settings }) {
  const { data: rows, isPending, error } = useWellnessQuery();

  // TSS diario acumulado — se usa tanto en el simulador como en el cómputo de esfuerzo
  const dailyTSS = useMemo(() => loadByDay(activities), [activities]);

  const wellnessData = useMemo(() => {
    if (isPending) return [];
    if (rows && rows.length > 0) return rows.map(mapRow);
    return buildSimulatedWellness(settings, dailyTSS);
  }, [rows, isPending, settings, dailyTSS]);

  return { wellnessData, loading: isPending, error: error?.message ?? null, dailyTSS };
}
