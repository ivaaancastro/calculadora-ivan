// Resumen del mes del Calendario (Fase Premium D5). Sin React ni red: reglas deterministas.
import { getSportCategory } from './tssEngine';
import { formatNumber } from './formatters';
import { activityDayKey, planDayKey, toDateKey as key, toLocalDate } from './dates';

// Fechas en hora local: '2026-06-01' es el 1 de junio en cualquier huso (BUG-7).
const inMonth = (dayKey, year, month) => {
    const x = toLocalDate(dayKey);
    return x.getFullYear() === year && x.getMonth() === month;
};
const tssOf = (list) => Math.round(list.reduce((s, a) => s + (a.tss > 0 ? a.tss : 0), 0));
const minutesOf = (list) => Math.round(list.reduce((s, a) => s + (a.duration > 0 ? a.duration : 0), 0));

/**
 * @returns {{sessions:number, planned:number, pending:number, done:number, tss:number, tssPrev:number,
 *   deltaPct:number|null, minutes:number, minutesPrev:number, compliance:number|null, empty:boolean, sentence:string}}
 * `deltaPct` compara el tiempo entrenado (B7, RF-5).
 * `planned` = planificadas del mes con fecha <= hoy; `done` = las que tienen sesión real el mismo día y deporte;
 * `pending` = planificadas aún por venir.
 */
export const buildMonthSummary = ({ activities = [], plannedWorkouts = [], year, month, today = new Date() }) => {
    const real = (activities || []).filter((a) => !a.isPlanned);
    const cur = real.filter((a) => inMonth(activityDayKey(a.date), year, month));
    const prevDate = new Date(year, month - 1, 1);
    // Mes en curso: se compara con los mismos días del mes anterior (D2), no con el mes completo.
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    const prevLastDay = new Date(year, month, 0).getDate();
    const prevUpToDay = isCurrentMonth ? Math.min(today.getDate(), prevLastDay) : prevLastDay;
    const prev = real.filter((a) => inMonth(activityDayKey(a.date), prevDate.getFullYear(), prevDate.getMonth())
        && toLocalDate(activityDayKey(a.date)).getDate() <= prevUpToDay);
    const todayKey = key(today);

    const plans = (plannedWorkouts || []).filter((p) => inMonth(planDayKey(p.date), year, month));
    const due = plans.filter((p) => planDayKey(p.date) <= todayKey);
    const pending = plans.length - due.length;
    const used = new Set();
    let done = 0;
    due.forEach((p) => {
        const cat = getSportCategory(p.type || '');
        const idx = cur.findIndex((a, i) => !used.has(i) && activityDayKey(a.date) === planDayKey(p.date) && getSportCategory(a.type || '') === cat);
        if (idx >= 0) { used.add(idx); done += 1; }
    });

    const tss = tssOf(cur);
    const tssPrev = tssOf(prev);
    const minutes = minutesOf(cur);
    const minutesPrev = minutesOf(prev);
    const deltaPct = minutesPrev > 0 ? Math.round(((minutes - minutesPrev) / minutesPrev) * 1000) / 10 : null;
    const compliance = due.length > 0 ? Math.round((done / due.length) * 100) : null;
    const empty = cur.length === 0 && plans.length === 0;

    // La frase solo dice la comparación (B6, D6): sesiones, tiempo, plan y cumplimiento van en las cifras.
    let sentence = '';
    if (empty) {
        sentence = 'Sin sesiones este mes. Planifica una para empezar a ver tu constancia.';
    } else if (cur.length === 0) {
        sentence = 'Aún no has registrado sesiones este mes.';
    } else if (deltaPct != null) {
        if (Math.abs(deltaPct) < 2) {
            sentence = `Un tiempo parecido al ${isCurrentMonth ? 'de los mismos días del mes anterior' : 'del mes anterior'}.`;
        } else {
            const ref = isCurrentMonth ? 'en los mismos días del mes anterior' : 'el mes anterior';
            const amount = formatNumber(Math.abs(deltaPct), Number.isInteger(deltaPct) ? 0 : 1);
            sentence = `Un ${amount} % ${deltaPct > 0 ? 'más' : 'menos'} tiempo que ${ref}.`;
        }
    }
    return { sessions: cur.length, comparedDays: isCurrentMonth ? prevUpToDay : null, planned: due.length, pending, done, tss, tssPrev, deltaPct, minutes, minutesPrev, compliance, empty, sentence };
};
