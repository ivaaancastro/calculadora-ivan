import { useEffect } from "react";
import { useAppStore } from "../store/useAppStore";
import { useIntervalsSync } from "./useIntervalsSync";
import { useProfileQuery } from "./queries/useProfileQuery";

/**
 * Intentos ya lanzados en esta carga de la app (día + credenciales), acaben bien o mal.
 * Vive fuera del render y solo en memoria: cubre el sync en curso, el doble efecto de
 * StrictMode y un remontaje, y al recargar se vuelve a intentar si no hubo éxito.
 */
const attempted = new Set();

/**
 * useIntervalsAutoSync — Auto-sync diario de Intervals.icu.
 *
 * Responsabilidad única: ejecutar una sincronización automática de Intervals.icu
 * una vez al día, cuando los datos han terminado de cargarse y el usuario tiene
 * configuradas sus credenciales de Intervals.icu.
 *
 * Recibe `loading` y `settings` como parámetros.
 */
export function useIntervalsAutoSync({ loading, settings }) {
  const {
    setUploadState,
  } = useAppStore();
  const { syncAll } = useIntervalsSync();
  // Solo `refetch`, que es estable: el objeto de la consulta cambia en cada render.
  const { query: { refetch } } = useProfileQuery();
  const { intervalsId, intervalsKey, intervalsLastSynced } = settings ?? {};

  // ── Auto-sync diario de Intervals.icu ────────────────────────────────────
  // Se ejecuta una vez al día, cuando los datos han terminado de cargarse.
  useEffect(() => {
    if (loading) return;
    if (!intervalsId || !intervalsKey) return;

    const today        = new Date().toDateString();
    const lastSyncDate = intervalsLastSynced
      ? new Date(intervalsLastSynced).toDateString()
      : null;
    if (lastSyncDate === today) return;

    const attempt = JSON.stringify([today, intervalsId, intervalsKey]);
    if (attempted.has(attempt)) return;
    // Se marca antes de sincronizar: `setUploadState` vuelve a renderizar al instante.
    attempted.add(attempt);

    setUploadState(true, 'Sincronizando Intervals.icu...');
    syncAll({ intervalsId, intervalsKey })
      .then((result) => {
        if (result) refetch();
      })
      .finally(() => setUploadState(false, null));
  }, [loading, intervalsId, intervalsKey, intervalsLastSynced, syncAll, setUploadState, refetch]);
}
