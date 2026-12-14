import React from 'react';
import { useGarminWellnessQuery } from '../../hooks/queries/useGarminWellnessQuery';
import { dataOriginText } from '../../utils/dataOrigin';

/** Línea de origen de los datos de bienestar. Siempre visible: nunca dentro de un popover. */
export const DataOrigin = ({ settings, hasData, className = '' }) => {
    const { data: garmin } = useGarminWellnessQuery(settings);
    const text = dataOriginText({ hasData, garmin });
    return text ? <p data-origin="wellness" className={`text-xs text-ink-4 ${className}`}>{text}</p> : null;
};
