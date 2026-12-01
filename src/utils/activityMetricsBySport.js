/**
 * Detalle de actividad por deporte (spec-detalle-por-deporte).
 *
 * Funciones puras y una única tabla de datos (`SPORT_BLOCKS`) que codifica la
 * matriz deporte × bloque de la spec. Cambiar una celda = cambiar una línea.
 * Sin React ni estilos.
 */

import { formatMinutes, formatNumber } from './formatters';
import { sportOf } from './sport';
import { GLOSSARY, UNITS } from './glossary';

/** Deportes reconocidos. La caminata se agrupa con el senderismo (`hike`). */
export const SPORTS = ['bike', 'run', 'hike', 'strength', 'generic'];

const normalize = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const hasAny = (t, words) => words.some((w) => t.includes(w));

/** `sportOf` → diseño del detalle; lo que no aparece aquí es genérico. */
const DETAIL_BY_SPORT = { bike: 'bike', run: 'run', strength: 'strength', walk: 'hike' };

/**
 * Diseño de detalle para `activity.type`. La clasificación es la de toda la app (`sportOf`, spec-b7
 * RF-1) con dos excepciones solo de diseño: `Workout` es genérico (no se sabe si es de fuerza) y
 * «montaña» / «hiking» se ven como senderismo.
 */
export function detectSportType(activityType) {
    const t = normalize(activityType);
    if (!t || t === 'workout') return 'generic';
    const sport = sportOf(activityType);
    if (sport === 'other' && hasAny(t, ['montana', 'hiking'])) return 'hike';
    return DETAIL_BY_SPORT[sport] || 'generic';
}

/** ¿El deporte se muestra con ritmo (min/km) en vez de velocidad? */
export const isPaceSport = (sport) => sport === 'run' || sport === 'hike';

/** A pie el registro cuenta zancadas de una pierna: la cadencia en pasos por minuto es el doble. */
export const cadenceFactor = (sport) => (isPaceSport(sport) ? 2 : 1);

/**
 * Matriz deporte × bloque.
 *  - metrics:   ids del resumen superior, en orden ('speedPace' = ritmo o velocidad).
 *  - more:      ids que van plegados en «Más métricas» (spec-b7, RF-6).
 *  - tabs:      pestañas opcionales ('map' requiere GPS; 'laps' en genérico requiere datos).
 *  - charts:    gráficas de Análisis y picos asociados.
 *  - detail:    bloques propios del deporte bajo las gráficas (subidas y picos de potencia).
 *  - zones:     tipos de zonas ofrecidos (FC por defecto).
 */
export const SPORT_BLOCKS = {
    bike: {
        metrics: ['kcal', 'tss', 'wattsAvg', 'np', 'if', 'vi', 'work', 'hrAvg', 'speedPace', 'cadence', 'distance', 'duration', 'elevation', 'ef', 'decoupling'],
        more: ['if', 'vi', 'work', 'ef', 'decoupling'],
        tabs: { map: true, laps: 'always' },
        charts: { speed: true, power: true, cadence: true, altitude: true },
        detail: { climbPro: true, powerPeaks: true },
        zones: ['hr', 'power'],
    },
    run: {
        metrics: ['kcal', 'hrAvg', 'speedPace', 'cadence', 'distance', 'duration', 'elevation', 'tss', 'decoupling'],
        tabs: { map: true, laps: 'always' },
        charts: { speed: true, power: false, cadence: true, altitude: true },
        detail: { climbPro: false, powerPeaks: false },
        zones: ['hr', 'pace'],
    },
    hike: {
        metrics: ['kcal', 'hrAvg', 'speedPace', 'distance', 'duration', 'elevation', 'tss'],
        tabs: { map: true, laps: 'always' },
        charts: { speed: true, power: false, cadence: false, altitude: true },
        detail: { climbPro: false, powerPeaks: false },
        zones: ['hr'],
    },
    strength: {
        metrics: ['kcal', 'duration', 'hrAvg', 'tss'],
        tabs: { map: false, laps: 'never' },
        charts: { speed: false, power: false, cadence: false, altitude: false },
        detail: { climbPro: false, powerPeaks: false },
        zones: ['hr'],
    },
    generic: {
        metrics: ['kcal', 'distance', 'duration', 'elevation', 'hrAvg', 'speedPace', 'tss'],
        tabs: { map: true, laps: 'ifData' },
        charts: { speed: true, power: false, cadence: false, altitude: true },
        detail: { climbPro: false, powerPeaks: false },
        zones: ['hr'],
    },
};

export const getBlocksForSport = (sport) => SPORT_BLOCKS[sport] || SPORT_BLOCKS.generic;

const positive = (v) => Number.isFinite(Number(v)) && Number(v) > 0;

/**
 * Pestañas visibles. `hasGps`: hay polyline o latlng; `hasLaps`: hay intervalos.
 * Análisis siempre; Mapa solo con GPS; Intervalos según deporte.
 */
export function getTabsForSport(sport, { hasGps = false, hasLaps = false } = {}) {
    const b = getBlocksForSport(sport);
    const tabs = [{ id: 'analyze', label: 'Análisis' }];
    if (b.tabs.map && hasGps) tabs.push({ id: 'map', label: 'Mapa' });
    if (b.tabs.laps === 'always' || (b.tabs.laps === 'ifData' && hasLaps)) tabs.push({ id: 'laps', label: 'Intervalos' });
    return tabs;
}

/** Tipos de zonas ofrecidos según deporte y datos disponibles (siempre FC primero). */
export function getZoneOptions(sport, { hasHr = false, hasPace = false, hasPower = false } = {}) {
    const opts = [];
    for (const z of getBlocksForSport(sport).zones) {
        if (z === 'hr' && hasHr) opts.push({ value: 'hr', label: 'FC' });
        if (z === 'pace' && hasPace) opts.push({ value: 'pace', label: 'Ritmo' });
        if (z === 'power' && hasPower) opts.push({ value: 'power', label: 'Potencia' });
    }
    return opts;
}

/** Definiciones de todas las métricas posibles del resumen (show = tiene dato). */
export function buildMetricDefs(activity, proMetrics, sport, speedMetric) {
    const pm = proMetrics || {};
    const cadenceUnit = isPaceSport(sport) ? UNITS.cadenceRun : UNITS.cadenceBike;
    const isPace = speedMetric?.label === GLOSSARY.pace.name;
    return {
        kcal: { id: 'kcal', metricId: 'kcal', label: GLOSSARY.kcal.name, value: Math.round(activity.calories || 0), unit: 'kcal', show: positive(activity.calories) },
        distance: { id: 'distance', metricId: 'distance', label: GLOSSARY.distance.name, value: formatNumber((activity.distance || 0) / 1000, 2), unit: 'km', show: positive(activity.distance) },
        duration: { id: 'duration', metricId: 'duration', label: GLOSSARY.duration.name, value: formatMinutes(activity.duration || 0), unit: null, show: positive(activity.duration) },
        elevation: { id: 'elevation', metricId: 'elevation', label: GLOSSARY.elevation.name, value: activity.elevation_gain || 0, unit: 'm', show: positive(activity.elevation_gain) },
        hrAvg: { id: 'hrAvg', metricId: 'hrAvg', label: GLOSSARY.hrAvg.name, value: activity.hr_avg, unit: UNITS.hr, accent: 'text-hr', show: positive(activity.hr_avg) },
        speedPace: speedMetric
            ? { id: isPace ? 'pace' : 'speed', metricId: isPace ? 'pace' : 'speed', label: speedMetric.label, value: speedMetric.value, unit: speedMetric.unit, accent: 'text-speed', show: true }
            : { id: 'speedPace', show: false },
        tss: { id: 'tss', metricId: 'load', label: GLOSSARY.load.name, value: Math.round(activity.tss || 0), unit: null, accent: 'text-load', show: positive(activity.tss) },
        if: { id: 'if', metricId: 'if', label: GLOSSARY.if.name, value: positive(pm.ifFactor) ? formatNumber(pm.ifFactor, 2) : pm.ifFactor, unit: null, accent: 'text-power', show: positive(pm.ifFactor) },
        vi: { id: 'vi', metricId: 'vi', label: GLOSSARY.vi.name, value: formatNumber(pm.vi, 2), unit: null, accent: 'text-power', show: positive(pm.vi) },
        work: { id: 'work', metricId: 'work', label: GLOSSARY.work.name, value: pm.workKj, unit: 'kJ', show: positive(pm.workKj) },
        wattsAvg: { id: 'wattsAvg', metricId: 'wattsAvg', label: GLOSSARY.wattsAvg.name, value: pm.avgWatts, unit: 'w', accent: 'text-power', show: positive(pm.avgWatts) },
        np: { id: 'np', metricId: 'np', label: GLOSSARY.np.name, value: pm.npWatts, unit: 'w', accent: 'text-power-strong', show: positive(pm.npWatts) },
        ef: { id: 'ef', metricId: 'ef', label: GLOSSARY.ef.name, value: pm.efObj?.value, unit: pm.efObj?.unit, show: !!pm.efObj },
        decoupling: { id: 'decoupling', metricId: 'decoupling', label: GLOSSARY.decoupling.name, value: pm.decouplingObj?.value, unit: '%', accent: pm.decouplingObj?.color, show: !!pm.decouplingObj },
        cadence: { id: 'cadence', metricId: 'cadence', label: GLOSSARY.cadence.name, value: pm.cadenceAvg, unit: cadenceUnit, show: positive(pm.cadenceAvg) },
    };
}

/** Métricas del resumen a pintar para la actividad: por deporte y solo con dato. */
export function getMetricsForSport(sport, activity, proMetrics, speedMetric) {
    const defs = buildMetricDefs(activity, proMetrics, sport, speedMetric);
    const { metrics, more = [] } = getBlocksForSport(sport);
    return metrics.map((id) => defs[id] && { ...defs[id], more: more.includes(id) }).filter((d) => d && d.show);
}

/**
 * Aplica la matriz a la serie de la gráfica: lo que el deporte no muestra se
 * anula (null), de modo que gráficas, picos y HUD lo omiten sin más cambios.
 */
export function applyChartBlocks(chartData, sport) {
    const { charts } = getBlocksForSport(sport);
    if (charts.speed && charts.power && charts.cadence && charts.altitude) return chartData;
    return chartData.map((pt) => ({
        ...pt,
        speed: charts.speed ? pt.speed : null,
        pace: charts.speed ? pt.pace : null,
        watts: charts.power ? pt.watts : null,
        cadence: charts.cadence ? pt.cadence : null,
        alt: charts.altitude ? pt.alt : null,
    }));
}

/** Cifras protagonistas del hero (v2), por deporte y en orden de preferencia. */
const HERO_KEYS = {
    bike: ['distance', 'duration', 'speed'],
    run: ['distance', 'duration', 'pace'],
    hike: ['distance', 'duration', 'elevation'],
    strength: ['duration', 'kcal', 'hrAvg'],
    generic: ['duration', 'distance', 'kcal'],
};

/**
 * Separa las métricas ya filtradas (`getMetricsForSport`) en 3 protagonistas, el resto a la vista y
 * las plegadas (`more`). Si falta alguna preferida se completa con las siguientes visibles; sin duplicados.
 */
export function pickHeroMetrics(sport, metrics) {
    const list = metrics || [];
    const wanted = HERO_KEYS[sport] || HERO_KEYS.generic;
    const hero = wanted.map((id) => list.find((m) => m.id === id)).filter(Boolean);
    for (const m of list) {
        if (hero.length >= 3) break;
        if (!hero.includes(m) && !m.more) hero.push(m);
    }
    const others = list.filter((m) => !hero.includes(m));
    return { hero: hero.slice(0, 3), rest: others.filter((m) => !m.more), more: others.filter((m) => m.more) };
}
