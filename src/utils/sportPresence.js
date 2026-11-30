// Qué deportes practica la persona y qué datos tiene (spec-b7, RF-2). Funciones puras.
import { sportOf } from './sport';
import { activityDayKey, addDays, todayKey } from './dates';

/** Días que cuentan, hoy incluido. */
export const PRESENCE_WINDOW_DAYS = 90;

/**
 * Lo que se puede saber con las actividades en memoria.
 * `powerCandidates`: salidas en bici de la ventana con vatios medios (pueden ser estimados por Strava).
 * `cachedPower`: alguna de ellas ya tiene en caché la serie `watts`, que solo existe si se midió.
 * @returns {{run:boolean, bike:boolean, powerCandidates:Array<string|number>, cachedPower:boolean}}
 */
export const readSportPresence = (activities, today = todayKey()) => {
    const from = addDays(today, -(PRESENCE_WINDOW_DAYS - 1));
    let run = false;
    let bike = false;
    let cachedPower = false;
    const powerCandidates = [];
    for (const a of activities || []) {
        if (!(activityDayKey(a.date) >= from)) continue;
        const sport = sportOf(a.type);
        if (sport === 'run') run = true;
        if (sport !== 'bike') continue;
        bike = true;
        if (!(Number(a.watts_avg) > 0)) continue;
        powerCandidates.push(a.id);
        if (a.streams_data?.watts) cachedPower = true;
    }
    return { run, bike, powerCandidates, cachedPower };
};

/**
 * `measured`: respuesta de la consulta (true/false) o `undefined` mientras no hay respuesta (o falló).
 * 'pending' se trata como «sí»: la potencia solo desaparece con un «no» confirmado.
 * @returns {'yes'|'no'|'pending'}
 */
export const powerMeterState = ({ powerCandidates, cachedPower }, measured) => {
    if (powerCandidates.length === 0) return 'no';
    if (cachedPower || measured === true) return 'yes';
    return measured === false ? 'no' : 'pending';
};
