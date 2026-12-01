// Clasificación única de deporte (spec-capa6-v2-premium, RF-C6 / DUP-2).
// Las reglas viven en `getSportCategory` (tssEngine): aquí solo se traducen a las claves de la UI.
import { getSportCategory } from './tssEngine';

/** @typedef {'run'|'bike'|'swim'|'walk'|'strength'|'other'} Sport */

const BY_CATEGORY = { run: 'run', ride: 'bike', swim: 'swim', walk: 'walk', strength: 'strength' };

/** Deporte normalizado de un tipo de actividad (inglés de Strava o español de la app). @returns {Sport} */
export const sportOf = (type) => BY_CATEGORY[getSportCategory(type ?? '')] ?? 'other';

/** Nombre en español de cada deporte (COP-1). */
export const SPORT_LABELS = {
    run: 'Carrera',
    bike: 'Ciclismo',
    swim: 'Natación',
    walk: 'Caminata',
    strength: 'Fuerza',
    other: 'Otros',
};

/** Nombre en español del deporte de un tipo de actividad. */
export const sportLabel = (type) => SPORT_LABELS[sportOf(type)];

/**
 * Tipo de actividad para mostrar (COP-1): el deporte en español («Ride» → «Ciclismo»); si no es un
 * deporte conocido se deja el tipo tal cual para no perder información («Kayaking»).
 */
export const activityTypeLabel = (type) => {
    const sport = sportOf(type);
    if (sport !== 'other') return SPORT_LABELS[sport];
    return type ? String(type) : SPORT_LABELS.other;
};

/** Deporte de una sesión planificada: «Workout» es la opción «Otro» del planificador, no fuerza. @returns {Sport} */
export const planSport = (type) => (type === 'Workout' ? 'other' : sportOf(type));

/** Tipo de una sesión planificada para mostrar: el deporte en español, u «Otro». */
export const planTypeLabel = (type) => (type === 'Workout' ? 'Otro' : activityTypeLabel(type));

/** Título de una sesión planificada sin nombre. */
export const defaultPlanTitle = (type) => {
    const sport = planSport(type);
    return sport === 'other' ? 'Entrenamiento' : `Entrenamiento de ${SPORT_LABELS[sport]}`;
};

/** Nombre escrito por el usuario; los autogenerados antiguos («Plan Ride») cuentan como sin nombre. */
export const planName = ({ name, type } = {}) => (!name || name === `Plan ${type}` ? '' : name);
