import { useEffect, useState } from 'react';
import { supabase } from '../../../supabase';

// La polilínea de una actividad no cambia: se pide una vez por id y se recuerda (P5 de B8a).
const cache = new Map();

/**
 * Polilínea resumida (`map_polyline`) de la actividad. La consulta ligera de `activities` ya no la trae
 * (fila sin el campo → `undefined`): se pide solo la de esta actividad al abrir el detalle.
 * Si la fila ya la trae (alta o sincronización recién hecha), no hay petición.
 * Un fallo equivale a «sin polilínea»: el mapa cae a los `latlng` de los streams, como antes.
 */
export const useActivityPolyline = (activity) => {
    const id = activity?.id;
    const inRow = activity?.map_polyline;
    const [fetched, setFetched] = useState(() => ({ id, value: cache.get(id) }));

    useEffect(() => {
        if (id == null || inRow !== undefined || cache.has(id)) return;
        let cancelled = false;
        Promise.resolve(supabase.from('activities').select('map_polyline').eq('id', id).single())
            .then(({ data, error }) => {
                if (error) throw error;
                const value = data?.map_polyline || '';
                cache.set(id, value);
                if (!cancelled) setFetched({ id, value });
            })
            .catch(() => { if (!cancelled) setFetched({ id, value: '' }); });
        return () => { cancelled = true; };
    }, [id, inRow]);

    if (inRow !== undefined) return inRow;
    if (cache.has(id)) return cache.get(id);
    return fetched.id === id ? fetched.value : undefined;
};

/** Solo para pruebas. */
export const clearPolylineCache = () => cache.clear();
