/**
 * Contexto de una sesión para el coach (spec beneficio-coach §8): Fitness de la víspera, Fatiga y Forma
 * al acabar el día, carga de la semana, lo habitual del usuario en ese deporte y días duros seguidos.
 * Función pura sobre datos ya cargados (serie del PMC y actividades); todo es `null` si no hay datos.
 */
import { activityDayKey, addDays } from './dates';
import { getSportCategory } from './tssEngine';
import { trainingBenefit } from './trainingBenefit';

/** Ventana (días) y mínimo de sesiones para calcular el TSS habitual. */
export const TYPICAL_WINDOW_DAYS = 42;
export const TYPICAL_MIN_SAMPLES = 3;
/** Días previos que se miran para contar días duros seguidos. */
export const HARD_LOOKBACK_DAYS = 3;
/** Beneficios que cuentan como día duro. */
export const HARD_IDS = Object.freeze(['threshold', 'vo2', 'anaerobic']);

const median = (values) => {
    const s = [...values].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** TSS mediano de las sesiones del mismo deporte en las últimas semanas (sin la actual). `null` si hay pocas. */
const typicalTssFor = (activity, activities, day) => {
    const category = getSportCategory(activity.type);
    const from = addDays(day, -TYPICAL_WINDOW_DAYS);
    const tss = activities
        .filter((a) => a !== activity && String(a.id) !== String(activity.id))
        .filter((a) => {
            const d = activityDayKey(a.date);
            return d >= from && d < day && getSportCategory(a.type) === category && a.tss > 0;
        })
        .map((a) => a.tss);
    return tss.length >= TYPICAL_MIN_SAMPLES ? median(tss) : null;
};

/** Días duros consecutivos justo antes de `day` (0 si ayer no lo fue). Se estima sin streams. */
const hardDaysBefore = (day, activities, settings) => {
    const hardDays = new Set();
    const from = addDays(day, -HARD_LOOKBACK_DAYS);
    for (const a of activities) {
        const d = activityDayKey(a.date);
        if (d < from || d >= day) continue;
        const b = trainingBenefit({ ...a, streams_data: undefined }, settings);
        if (b && HARD_IDS.includes(b.id)) hardDays.add(d);
    }
    let streak = 0;
    for (let d = addDays(day, -1); hardDays.has(d); d = addDays(d, -1)) streak++;
    return streak;
};

/**
 * @param {{ activity: object, activities?: object[], series?: object[], settings?: object, today?: string }} input
 * `series` es `fullSeries` del PMC. Devuelve `ctl` (víspera), `fatigue` y `form` (al acabar el día, ya con la sesión), `eveForm` (de la víspera: con la que se llegó),
 * `load7` (TSS de los 7 días previos), `typicalTss`, `hardBefore` e `isRecent` (ayer u hoy: «mañana» tiene sentido).
 */
export function buildSessionContext({ activity, activities = [], series = [], settings = {}, today = '' }) {
    const empty = { ctl: null, fatigue: null, form: null, eveForm: null, load7: null, typicalTss: null, hardBefore: 0, isRecent: false };
    const day = activity ? activityDayKey(activity.date) : '';
    if (!day) return empty;

    const byDate = new Map(series.map((p) => [p.date, p]));
    const eve = byDate.get(addDays(day, -1));
    const end = byDate.get(day);

    let load7 = null;
    if (eve) {
        load7 = 0;
        for (let i = 1; i <= 7; i++) load7 += byDate.get(addDays(day, -i))?.dailyTss ?? 0;
    }

    return {
        ctl: eve ? eve.ctl : null,
        fatigue: end ? end.atl : null,
        form: end ? end.tsb : null,
        eveForm: eve ? eve.tsb : null,
        load7,
        typicalTss: typicalTssFor(activity, activities, day),
        hardBefore: hardDaysBefore(day, activities, settings),
        isRecent: !!today && day >= addDays(today, -1),
    };
}
