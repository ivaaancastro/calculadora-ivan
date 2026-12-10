/**
 * Resumen del coach (spec beneficio-coach §8): 2–4 frases deterministas, en tuteo y sin jerga, más una línea
 * «Para mañana». No nombra el beneficio (lo hace el chip) ni repite cifras visibles en otras tarjetas.
 * Todas las frases viven aquí. Función pura, sin React.
 */

/** Tope de caracteres del resumen completo (frases + «Para mañana»). */
export const MAX_CHARS = 280;
export const FORM_VERY_LOW = -30;
export const FORM_LOW = -20;
export const FORM_HIGH = 15;
export const LOAD_RATIO_HIGH = 1.4;
export const LOAD_RATIO_LOW = 0.6;
/** Sesión mínima para comentar la deriva del pulso, y deriva (%) a partir de la cual se comenta. */
export const OBSERVE_MIN_MINUTES = 45;
export const DRIFT_HIGH = 8;
export const DRIFT_STABLE = 3;

const HARD_IDS = ['threshold', 'vo2', 'anaerobic'];
const STEADY_IDS = ['recovery', 'maintenance', 'base', 'tempo'];

/** Qué ha sido la sesión, sin nombrarla. */
const WHAT = Object.freeze({
    recovery: 'Una salida para soltar las piernas: casi no cuesta y deja asimilar lo anterior.',
    maintenance: 'Lo justo para no perder tu nivel, sin pretender más.',
    base: 'De las que suman sin gastar demasiado: tu cuerpo la asimila rápido.',
    tempo: 'Mucho rato a buen nivel sin pasarte: se nota, pero se recupera bien.',
    threshold: 'Una sesión exigente que empuja tu límite: pide estar fresco para repetirla.',
    vo2: 'Una sesión dura, de las que cuestan: sube tu capacidad máxima y se paga en cansancio.',
    anaerobic: 'Esfuerzos cortos y explosivos: cansan más los músculos que el corazón.',
    strength: 'Sesión con cargas: el pulso no refleja bien su efecto, así que no se valora por intensidad.',
});
/** Senderismo y caminata: volumen y desnivel, no calidad (§8.3). */
const WHAT_HIKE = Object.freeze({
    recovery: 'Un paseo tranquilo que mueve las piernas sin cargarlas.',
    maintenance: 'Un día de monte ligero: mantiene el volumen sin pasar factura.',
    base: 'Un día largo de monte: suma volumen y resistencia más que intensidad.',
    tempo: 'Un día de monte con ritmo fuerte: pesa más el desnivel que la distancia.',
    threshold: 'Un día de monte muy exigente: mucho desnivel a un ritmo que cuesta sostener.',
    vo2: 'Un día de monte muy duro: subidas intensas que se pagan en cansancio.',
    anaerobic: 'Un día de monte con tramos explosivos: cuestas cortas y fuertes.',
});
/** Con aviso de carga la frase de «qué ha sido» es esta, para no contradecirla (vale para cualquier etiqueta). */
const WHAT_HIGH_LOAD = 'Te ha exigido bastante más de lo habitual.';
const WHAT_SHORT = 'Es demasiado corta para valorar su efecto.';
const WHAT_NO_DATA = 'Sin pulso ni potencia no se puede valorar el esfuerzo de esta sesión.';

const FIT = Object.freeze({
    tired: 'Llegas con la fatiga alta.',
    fresh: 'Llegas fresco, con margen para cargar.',
    moreLoad: 'Ha tenido más carga que tus salidas recientes.',
    lessLoad: 'Ha tenido menos carga que tus salidas recientes.',
    heavyWeek: 'Llevas una semana cargada.',
    lightWeek: 'Llevas una semana tranquila.',
});

const OBSERVATION = Object.freeze({
    drift: 'Tu pulso derivó al alza a igual esfuerzo: señal de cansancio o de calor.',
    stable: 'Pulso muy estable de principio a fin: buena eficiencia.',
});

const TOMORROW = Object.freeze({
    rest: 'Para mañana: descanso o algo muy suave de 30–40 min.',
    hardStreak: 'Para mañana: suave o descanso; ya llevas dos días intensos.',
    hard: 'Para mañana: suave o descanso; la sesión intensa de hoy ya ha hecho su trabajo.',
    tempo: 'Para mañana: algo moderado o descanso, mejor sin otra sesión intensa.',
    base: 'Para mañana: puedes repetir o subir un punto si te encuentras bien.',
    easy: 'Para mañana: estás listo para una sesión intensa si el plan lo pide.',
    strength: 'Para mañana: algo suave y deja descansar el grupo muscular trabajado.',
    unknown: 'Para mañana: elige según cómo te encuentres.',
});

const whatSentence = ({ id, sport, short, loadWarning }) => {
    if (!id) return short ? WHAT_SHORT : WHAT_NO_DATA;
    if (loadWarning && id !== 'strength') return WHAT_HIGH_LOAD;
    if (sport === 'hike' && WHAT_HIKE[id]) return WHAT_HIKE[id];
    return WHAT[id];
};

/** Una frase sobre cómo encaja con lo habitual, por prioridad; `null` si no hay nada que decir. */
const fitSentence = ({ tss }, ctx) => {
    // Con la forma de la víspera: la de fin de día ya incluye la sesión.
    if (ctx.isRecent && ctx.eveForm != null) {
        if (ctx.eveForm <= FORM_LOW) return FIT.tired;
        if (ctx.eveForm >= FORM_HIGH) return FIT.fresh;
    }
    if (ctx.typicalTss > 0 && tss > 0) {
        const ratio = tss / ctx.typicalTss;
        if (ratio >= LOAD_RATIO_HIGH) return FIT.moreLoad;
        if (ratio <= LOAD_RATIO_LOW) return FIT.lessLoad;
    }
    if (ctx.load7 != null && ctx.ctl > 0) {
        const ratio = ctx.load7 / (ctx.ctl * 7);
        if (ratio >= 1.3) return FIT.heavyWeek;
        if (ratio <= 0.7) return FIT.lightWeek;
    }
    return null;
};

/** Observación propia de la sesión (deriva del pulso en sesiones estables y largas). */
const observationSentence = ({ id, sport, minutes, driftPct }) => {
    if (!STEADY_IDS.includes(id) || sport === 'hike' || sport === 'strength') return null;
    if (!(minutes >= OBSERVE_MIN_MINUTES) || !Number.isFinite(driftPct)) return null;
    if (driftPct > DRIFT_HIGH) return OBSERVATION.drift;
    if (driftPct >= -DRIFT_STABLE && driftPct <= DRIFT_STABLE) return OBSERVATION.stable;
    return null;
};

/** «Para mañana», tabla de §8.2. */
const tomorrowLine = ({ id, loadWarning }, ctx) => {
    // Solo tiene sentido en una sesión de ayer u hoy.
    if (!ctx.isRecent) return '';
    if (loadWarning || (ctx.isRecent && ctx.form != null && ctx.form <= FORM_VERY_LOW)) return TOMORROW.rest;
    if (HARD_IDS.includes(id)) return ctx.hardBefore + 1 >= 2 ? TOMORROW.hardStreak : TOMORROW.hard;
    if (id === 'tempo') return TOMORROW.tempo;
    if (id === 'base') return TOMORROW.base;
    if (id === 'maintenance' || id === 'recovery') return TOMORROW.easy;
    if (id === 'strength') return TOMORROW.strength;
    return TOMORROW.unknown;
};

/**
 * @param {{ benefit?: {id?: string|null, loadWarning?: boolean, tss?: number}|null, sport?: string,
 *   minutes?: number, driftPct?: number|null, context?: object }} input
 * `benefit` es `null` si no hay etiqueta; `minutes` es la duración de la sesión. Devuelve `summary` (1–3 frases),
 * `tomorrow` («Para mañana: …», vacío si la sesión no es reciente) y `sentences` (todas juntas, para pruebas).
 */
export function buildCoachSummary({ benefit = null, sport = 'generic', minutes = 0, driftPct = null, context = {} } = {}) {
    const ctx = { ctl: null, form: null, eveForm: null, load7: null, typicalTss: null, hardBefore: 0, isRecent: false, ...context };
    const b = { id: benefit?.id ?? null, loadWarning: !!benefit?.loadWarning, tss: benefit?.tss ?? 0 };

    const what = whatSentence({ id: b.id, sport, short: minutes > 0 && minutes < 10, loadWarning: b.loadWarning });
    const tomorrow = tomorrowLine(b, ctx);
    const optional = [fitSentence(b, ctx), observationSentence({ id: b.id, sport, minutes, driftPct })].filter(Boolean);

    // Si no cabe, se quitan primero la observación y luego el encaje (§8.4: ≤ 280 caracteres).
    let kept = optional;
    const total = (extra) => [what, ...extra, tomorrow].filter(Boolean).join(' ').length;
    while (kept.length && total(kept) > MAX_CHARS) kept = kept.slice(0, -1);

    const summarySentences = [what, ...kept];
    return { summary: summarySentences.join(' '), tomorrow, sentences: [...summarySentences, tomorrow].filter(Boolean) };
}
