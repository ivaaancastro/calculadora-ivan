import { formatPace, formatNumber } from '../../../utils/formatters';
import { sportOf } from '../../../utils/sport';
import { GLOSSARY } from '../../../utils/glossary';

/** Velocidad media (km/h) o ritmo medio (/km) según el deporte. */
export const getSpeedOrPace = (activity, isPaceBased) => {
    const speedMs = activity.speed_avg || 0; if (speedMs === 0) return null;
    if (!isPaceBased) return { value: formatNumber(speedMs * 3.6, 1), unit: 'km/h', label: GLOSSARY.speed.name };
    const minPerKm = 16.666666666667 / speedMs;
    return { value: formatPace(minPerKm), unit: '/km', label: GLOSSARY.pace.name };
};

/** Color del deporte según el tipo de actividad. */
export const getSportTheme = (type, ct) => {
    return ct.sports[sportOf(type)] || ct.sports.other;
};
