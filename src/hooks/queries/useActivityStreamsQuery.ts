/**
 * useActivityStreamsQuery.ts — Streams (telemetría) de las actividades, en su propia caché.
 *
 * B8a · P3. Antes colgaban de la consulta `['activities']`: cada refetch devolvía la lista ligera con
 * `streams_data: null` y borraba los ya cargados (S2). Ahora viven en claves propias que NO cuelgan de
 * `['activities']`, así que invalidar las actividades no las alcanza:
 *  - `['activity-streams','recent']`     últimos 95 días, al arrancar (cuando ya hay lista).
 *  - `['activity-streams','historical']` anteriores al corte, bajo demanda (rangos amplios).
 *
 * Ambas son incrementales: primero piden solo los `id` que tienen streams (ligero) y descargan
 * las 4 claves ligeras (P4) únicamente de los que aún no están en caché. Así un refetch no repite los ~7 MB.
 *
 * El valor de cada consulta es un `Record<id, streams_data>`.
 */
import { useState, useCallback, useMemo } from "react";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { supabase } from "../../supabase";
import { todayKey } from "../../utils/dates";
import { streamsWindowStart } from "../../utils/load";
import { markPartialStreams } from "../../utils/partialStreams";
import { requireUserId } from "./useActivitiesQuery";

export type StreamsById = Record<string | number, any>;

export const STREAMS_KEY = ['activity-streams'] as const;
export const RECENT_STREAMS_KEY = ['activity-streams', 'recent'] as const;
export const HISTORICAL_STREAMS_KEY = ['activity-streams', 'historical'] as const;

const EMPTY: StreamsById = {};

/**
 * B8a · P4. Al arrancar solo se piden las claves que usan las listas, el PMC, las curvas y el Perfil
 * (por ruta JSON de PostgREST, sin migración). Altitud, latlng, cadencia, distancia y vueltas solo
 * las lee el detalle, que descarga el stream completo bajo demanda (`fetchActivityStreams`).
 */
const LIGHT_KEYS = ['time', 'heartrate', 'watts', 'velocity_smooth'] as const;
const LIGHT_SELECT = ['id', ...LIGHT_KEYS.map((k) => `${k}:streams_data->${k}`)].join(',');

const toPartialStreams = (row: any) => {
    const out: Record<string, any> = {};
    for (const k of LIGHT_KEYS) if (row[k] != null) out[k] = row[k];
    return markPartialStreams(out);
};
/** Tamaño de los lotes de `in(id, …)` al descargar streams (acota la URL y cada respuesta). */
const BATCH = 40;

/**
 * Streams del rango que aún no están en `known`. Devuelve `known` más lo nuevo (misma referencia
 * si no hay nada nuevo, para no provocar renders).
 */
const fetchMissingStreams = async (
    userId: string,
    range: 'recent' | 'historical',
    known: StreamsById,
): Promise<StreamsById> => {
    const cutoff = streamsWindowStart(todayKey());
    let idsQuery = supabase.from('activities').select('id').eq('user_id', userId);
    idsQuery = range === 'recent' ? idsQuery.gte('date', cutoff) : idsQuery.lt('date', cutoff);
    const { data: idRows, error } = await idsQuery.not('streams_data', 'is', null);
    if (error) throw error;

    const missing = (idRows || []).map((r: any) => r.id).filter((id: any) => !(id in known));
    if (missing.length === 0) return known;

    const next: StreamsById = { ...known };
    for (let i = 0; i < missing.length; i += BATCH) {
        const { data, error: e } = await supabase
            .from('activities')
            .select(LIGHT_SELECT)
            .eq('user_id', userId)
            .in('id', missing.slice(i, i + BATCH));
        if (e) throw e;
        // Las filas son de actividades con `streams_data` (lo filtró la consulta de ids): `{}` parcial cuenta como cargada.
        for (const row of data || []) next[row.id] = toPartialStreams(row);
    }
    return next;
};

/** Guarda los streams de una actividad en la caché (descarga del detalle, deep sync). */
export const setActivityStreams = (queryClient: QueryClient, id: string | number, streams: any) => {
    queryClient.setQueryData(RECENT_STREAMS_KEY, (old: StreamsById | undefined) => ({ ...(old || EMPTY), [id]: streams }));
};

/** Pide los streams recientes que falten (tras un alta o una sincronización). Barato si no hay nuevos. */
export const refreshRecentStreams = (queryClient: QueryClient) =>
    queryClient.invalidateQueries({ queryKey: RECENT_STREAMS_KEY });

/** Vacía las cachés de streams (borrado de la base entera). */
export const clearStreamsCache = (queryClient: QueryClient) => {
    queryClient.setQueryData(RECENT_STREAMS_KEY, {});
    queryClient.setQueryData(HISTORICAL_STREAMS_KEY, {});
};

export const useActivityStreamsQuery = ({ enabled }: { enabled: boolean }) => {
    const [wantHistorical, setWantHistorical] = useState(false);

    // Un fallo no rompe la app: se avisa y se devuelve lo que hubiera (RF-9).
    const recent = useQuery({
        queryKey: RECENT_STREAMS_KEY,
        enabled,
        staleTime: 1000 * 60 * 30,
        queryFn: async ({ client }) => {
            const known = client.getQueryData<StreamsById>(RECENT_STREAMS_KEY) ?? EMPTY;
            try {
                return await fetchMissingStreams(await requireUserId(), 'recent', known);
            } catch (e) {
                console.warn('Carga de streams en segundo plano fallida:', e);
                return known;
            }
        },
    });

    const historical = useQuery({
        queryKey: HISTORICAL_STREAMS_KEY,
        enabled: wantHistorical,
        staleTime: Infinity,
        queryFn: async ({ client }) => {
            const known = client.getQueryData<StreamsById>(HISTORICAL_STREAMS_KEY) ?? EMPTY;
            return fetchMissingStreams(await requireUserId(), 'historical', known);
        },
    });

    const loadHistoricalStreams = useCallback(() => setWantHistorical(true), []);

    const streamsById = useMemo<StreamsById>(
        () => (historical.data ? { ...historical.data, ...recent.data } : recent.data ?? EMPTY),
        [recent.data, historical.data],
    );

    return {
        streamsById,
        loadHistoricalStreams,
        /** Pide solo los streams que falten (tras un alta manual). */
        refreshStreams: recent.refetch,
        isLoadingHistoricalStreams: historical.isFetching,
        hasLoadedHistoricalStreams: historical.isSuccess,
    };
};
