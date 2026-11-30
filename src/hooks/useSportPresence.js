/**
 * Deportes y datos de la persona (spec-b7, RF-2). El resto de la app lee de aquí; un selector manual
 * futuro se aplicaría sobre el objeto devuelto.
 */
import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { requireUserId } from './queries/useActivitiesQuery';
import { powerMeterState, readSportPresence } from '../utils/sportPresence';
import { todayKey } from '../utils/dates';

/** Cuelga de ['activities']: invalidar las actividades (sincronización) también la recalcula. */
export const POWER_METER_KEY = ['activities', 'power-meter'];

/**
 * ¿Alguna candidata tiene potencia medida, o aún no tiene telemetría (duda a favor)?
 * Pide como mucho un `id`; no descarga `streams_data`.
 */
export const fetchMeasuredPower = async (ids) => {
    const userId = await requireUserId();
    const { data, error } = await supabase
        .from('activities')
        .select('id')
        .eq('user_id', userId)
        .in('id', ids)
        .or('streams_data.is.null,streams_data->watts.not.is.null')
        .limit(1);
    if (error) throw error;
    return (data?.length ?? 0) > 0;
};

/** @returns {{run:boolean, bike:boolean, powerMeter:'yes'|'no'|'pending'}} */
export const useSportPresence = (activities) => {
    const today = todayKey();
    const found = useMemo(() => readSportPresence(activities, today), [activities, today]);
    const { data } = useQuery({
        queryKey: [...POWER_METER_KEY, found.powerCandidates],
        queryFn: () => fetchMeasuredPower(found.powerCandidates),
        enabled: found.powerCandidates.length > 0 && !found.cachedPower,
        staleTime: 1000 * 60 * 30,
        // Si cambian las candidatas, vale la última respuesta hasta que llegue la nueva: un «no»
        // confirmado no vuelve a «pendiente» (la pestaña Potencia reaparecería un momento).
        placeholderData: keepPreviousData,
    });
    const powerMeter = powerMeterState(found, data);
    return useMemo(() => ({ run: found.run, bike: found.bike, powerMeter }), [found.run, found.bike, powerMeter]);
};
