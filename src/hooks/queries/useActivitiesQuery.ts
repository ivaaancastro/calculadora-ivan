/**
 * useActivitiesQuery.ts — TanStack Query hook para las actividades del usuario.
 *
 * Solo columnas ligeras (sin streams_data): los streams viven en su propia consulta
 * (`useActivityStreamsQuery`, B8a · P3), de modo que un refetch de la lista no los descarta.
 *
 * Mutaciones expuestas:
 *  - deleteActivityMutation  — Borra una actividad por ID
 *  - clearDbMutation         — Borra todas las actividades del usuario
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../supabase";
import { clearStreamsCache } from "./useActivityStreamsQuery";

/** Columnas ligeras a solicitar en la primera fase (excluye streams_data). */
const LIGHT_COLS = [
    'id', 'date', 'type', 'duration', 'distance',
    'hr_avg', 'calories', 'user_id',
    'strava_id', 'elevation_gain', 'watts_avg', 'name', 'speed_avg',
].join(',');
// Fuera a propósito (P5 de B8a, ≈ −0,4 MB por arranque): `map_polyline` (el detalle la pide por id con
// `useActivityPolyline`) y las columnas que ninguna pantalla lee (`description`, `notes`,
// `effort_perceived`, `created_at`). Una vista nueva que las necesite debe pedirlas aparte.

/** Obtiene el user_id de la sesión activa, o lanza si no hay sesión. */
export const requireUserId = async (): Promise<string> => {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) throw new Error('No hay sesión activa');
    return userId;
};

export const useActivitiesQuery = () => {
    const queryClient = useQueryClient();
    // ── Query: actividades (columnas ligeras) ─────────────────────────────────
    const query = useQuery({
        queryKey: ['activities'],
        queryFn: async () => {
            const userId = await requireUserId();
            const { data: baseData, error } = await supabase
                .from('activities')
                .select(LIGHT_COLS)
                .eq('user_id', userId);

            if (error) throw error;

            return (baseData || [])
                .map((a: any) => ({ ...a, dateObj: new Date(a.date), streams_data: null }))
                .sort((a: any, b: any) => a.dateObj.getTime() - b.dateObj.getTime());
        },
        // 30 minutos de staleTime: las actividades no cambian frecuentemente
        staleTime: 1000 * 60 * 30,
    });

    // ── Mutation: borrar una actividad ────────────────────────────────────────
    const deleteActivityMutation = useMutation({
        mutationFn: async (id: string | number) => {
            const userId = await requireUserId();
            const { error } = await supabase
                .from('activities')
                .delete()
                .eq('id', id)
                .eq('user_id', userId); // Garantiza que sólo el dueño puede borrar
            if (error) throw error;
            return id;
        },
        onSuccess: (id) => {
            queryClient.setQueryData(['activities'], (old: any) =>
                old ? old.filter((a: any) => a.id !== id) : []
            );
        },
    });

    // ── Mutation: borrar todas las actividades ────────────────────────────────
    const clearDbMutation = useMutation({
        mutationFn: async () => {
            const userId = await requireUserId();
            const { error } = await supabase
                .from('activities')
                .delete()
                .eq('user_id', userId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.setQueryData(['activities'], []);
            clearStreamsCache(queryClient);
        },
    });

    return {
        query,
        deleteActivityMutation,
        clearDbMutation,
    };
};
