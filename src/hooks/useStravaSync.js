import { useCallback } from "react";
import { supabase } from "../supabase";
import { useAppStore } from "../store/useAppStore";
import { useQueryClient } from "@tanstack/react-query";
import { getSportCategory } from "../utils/tssEngine";
import toast from "react-hot-toast";
// Strava vía Edge Functions: el navegador no ve ni el secreto ni el access token (B8b).
import { stravaProxy, disconnectStravaServer, markStravaSynced, StravaApiError } from "../services/stravaProxy";
import { nextQuarterHour, saveWaitUntil } from "../utils/stravaState";
import { activityDayKey, planDayKey } from '../utils/dates';
import { POWER_METER_KEY } from './useSportPresence';
import { setActivityStreams, refreshRecentStreams } from './queries/useActivityStreamsQuery';

/**
 * useStravaSync — Sincronización con Strava.
 *
 * Responsabilidad única: desconexión de Strava, descarga de resúmenes de actividades
 * paginada, descarga de streams/telemetría y deep sync (manual y automático). Los tokens
 * viven en el servidor (`strava-proxy`); aquí no se leen ni se refrescan.
 *
 * Recibe `activities` y `plannedWorkouts` de useActivitiesData para calcular
 * existingIds y auto-completar workouts planificados.
 */
export function useStravaSync({ activities, plannedWorkouts, deletePlannedWorkout }) {
  const {
    isStravaConnected, setStravaConnected,
    setUploadState, setDeepSyncState, setStravaInfo,
  } = useAppStore();

  // Tras un 429 se espera al siguiente cuarto de hora (las ventanas de Strava son de 15 min).
  const startWait = useCallback(() => {
    const until = nextQuarterHour();
    saveWaitUntil(until);
    setStravaInfo({ stravaWaitUntil: until });
  }, [setStravaInfo]);

  const needReconnect = useCallback(() => {
    setStravaConnected(false);
    setStravaInfo({ stravaStatus: 'reauth_required' });
  }, [setStravaConnected, setStravaInfo]);
  const queryClient = useQueryClient();

  // ── Strava: desconexión ──────────────────────────────────────────────────

  const disconnectStrava = useCallback(async () => {
    try {
      await disconnectStravaServer();
    } catch (e) {
      console.error('Error al desconectar Strava:', e);
    }
    setStravaConnected(false);
  }, [setStravaConnected]);

  // ── Strava: descarga de telemetría ───────────────────────────────────────

  /**
   * Descarga los streams (telemetría segundo a segundo) y los laps de una actividad
   * desde la API de Strava y los persiste en Supabase.
   */
  const fetchActivityStreams = useCallback(async (activityId, stravaId) => {
    try {
      // 1. Comprobar si ya existe en Supabase
      const { data: dbAct } = await supabase
        .from('activities')
        .select('streams_data')
        .eq('id', activityId)
        .single();

      if (dbAct?.streams_data) {
        setActivityStreams(queryClient, activityId, dbAct.streams_data);
        return dbAct.streams_data;
      }

      if (!stravaId) return null;

      const [streamsRes, lapsRes] = await Promise.allSettled([
        stravaProxy('streams', { id: stravaId }),
        stravaProxy('laps', { id: stravaId }),
      ]);

      if (streamsRes.status === 'rejected') {
        const err = streamsRes.reason;
        if (err instanceof StravaApiError && err.status === 429) {
          startWait();
          toast.error('Strava pide esperar unos minutos antes de seguir descargando. Inténtalo más tarde.');
          return { error: 'rate_limit' };
        }
        if (err instanceof StravaApiError && err.status === 401) needReconnect();
        return null;
      }

      const streams = streamsRes.value;
      const laps = lapsRes.status === 'fulfilled' && Array.isArray(lapsRes.value) ? lapsRes.value : [];
      const enrichedStreams = { ...streams, laps };

      await supabase.from('activities')
        .update({ streams_data: enrichedStreams })
        .eq('id', activityId);

      setActivityStreams(queryClient, activityId, enrichedStreams);

      return enrichedStreams;
    } catch (e) {
      console.error('Error descargando telemetría:', e);
      return null;
    }
  }, [queryClient, startWait, needReconnect]);

  // ── Strava: sincronización de resúmenes + auto-completado de planes ──────

  /**
   * Traduce el tipo de actividad de Strava (inglés) al equivalente en español
   * usado en la aplicación.
   */
  const translateStravaType = (stravaType) => {
    const map = {
      Run:           'Carrera',
      Ride:          'Ciclismo',
      WeightTraining: 'Fuerza',
      Walk:          'Caminata',
      Swim:          'Natación',
    };
    return map[stravaType] || stravaType;
  };

  const handleStravaSync = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) throw new Error('Sesión no válida');

      setUploadState(true, 'Buscando historial...');

      let page       = 1;
      let hasMore    = true;
      let totalNew   = 0;
      const existingIds = new Set(activities.map((a) => String(a.strava_id)));

      // Optimización: sólo pedir actividades posteriores a la última registrada
      let afterEpoch;
      const stravaActs = activities.filter(a => a.strava_id);
      if (stravaActs.length > 0) {
        const latest = stravaActs.reduce((latest, curr) =>
          new Date(curr.date) > new Date(latest.date) ? curr : latest
        );
        const epoch = Math.floor(new Date(latest.date).getTime() / 1000) - 86400;
        afterEpoch  = Math.max(0, epoch);
      }

      // ── Fase 1: Descarga de resúmenes (paginada) ────────────────────
      while (hasMore) {
        setUploadState(true, `Sincronizando pág. ${page}...`);

        let stravaActivities;
        try {
          stravaActivities = await stravaProxy('activities', { page, per_page: 200, after: afterEpoch });
        } catch (err) {
          if (err instanceof StravaApiError && err.status === 401) {
            needReconnect();
            throw new Error('Hay que volver a conectar Strava.');
          }
          if (err instanceof StravaApiError && err.status === 429) {
            startWait();
            throw new Error('Strava pide esperar unos minutos. Vuelve a sincronizar más tarde.');
          }
          throw new Error('Error conectando con Strava');
        }
        if (!Array.isArray(stravaActivities) || stravaActivities.length === 0) { hasMore = false; break; }

        const newRows = stravaActivities
          .filter((act) => !existingIds.has(String(act.id)))
          .map((act) => ({
            user_id:        userId,
            date:           act.start_date_local,
            type:           translateStravaType(act.type),
            name:           act.name || 'Entreno sin título',
            description:    act.description || '',
            duration:       Math.round(act.moving_time / 60),
            hr_avg:         Number(act.average_heartrate) || 0,
            calories:       act.kilojoules || act.calories || 0,
            strava_id:      act.id,
            distance:       act.distance || 0,
            elevation_gain: act.total_elevation_gain || 0,
            watts_avg:      act.average_watts || 0,
            speed_avg:      act.average_speed || 0,
            map_polyline:   act.map?.summary_polyline || '',
          }));

        if (newRows.length > 0) {
          const { error: insertError } = await supabase.from('activities').insert(newRows);
          if (insertError) throw new Error(`Error BD: ${insertError.message}`);
          totalNew += newRows.length;

          // ── Auto-completado de planes ── ─────────────────────────
          const matchedIds  = new Set();

          for (const newAct of newRows) {
            const actDate     = activityDayKey(newAct.date);
            const actCategory = getSportCategory(newAct.type);
            const actDuration = newAct.duration || 0;

            const match = plannedWorkouts.find(p => {
              if (matchedIds.has(p.id)) return false;
              const planDate     = planDayKey(p.date);
              const planCategory = getSportCategory(p.type);
              if (planDate !== actDate || planCategory !== actCategory) return false;
              const planDuration = p.duration || 0;
              if (planDuration > 0 && actDuration > 0) {
                const ratio = actDuration / planDuration;
                return ratio >= 0.5 && ratio <= 1.5;
              }
              return true; // Sin duración → match por fecha + deporte
            });

            if (match) {
              matchedIds.add(match.id);
              await deletePlannedWorkout(match.id);
            }
          }
        }

        if (stravaActivities.length < 200) {
          hasMore = false;
        }
        page++;
      }

      if (totalNew > 0) {
        setUploadState(true, 'Refrescando base de datos...');
        await queryClient.invalidateQueries({ queryKey: ['activities'] });
        refreshRecentStreams(queryClient); // solo los streams que falten (consulta incremental)
      }

      // La lista ya está al día: se anota aquí, sin esperar a la telemetría (fase 2, más lenta).
      const syncedAt = await markStravaSynced();
      if (syncedAt) setStravaInfo({ stravaLastSyncAt: syncedAt, stravaStatus: 'active' });

      // ── Fase 2: Deep Sync automático (telemetría de nuevas actividades) ──
      const { data: { session: sess } } = await supabase.auth.getSession();
      const { data: withoutStreams } = await supabase
        .from('activities')
        .select('id, strava_id')
        .eq('user_id', sess.user.id)
        .not('strava_id', 'is', null)
        .is('streams_data', null);

      const toSync = withoutStreams || [];
      if (toSync.length > 0) {
        setDeepSyncState(true, { current: 1, total: toSync.length });
        for (let i = 0; i < toSync.length; i++) {
          setUploadState(true, `Descargando datos: ${i + 1} de ${toSync.length}...`);
          setDeepSyncState(true, { current: i + 1, total: toSync.length });
          await fetchActivityStreams(toSync[i].id, toSync[i].strava_id);
          await new Promise(r => setTimeout(r, 100));
        }
        // Con telemetría nueva puede cambiar la detección de potenciómetro (spec-b7, RF-2).
        queryClient.invalidateQueries({ queryKey: POWER_METER_KEY });
      }

      // ── Fase 3: Confirmación ────────────────────────────────────────
      setUploadState(true, totalNew > 0
        ? `¡Éxito! ${totalNew} actividades nuevas sincronizadas`
        : 'Todo al día y 100% sincronizado'
      );

    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeepSyncState(false, null);
      setTimeout(() => setUploadState(false, null), 4000);
    }
  }, [
    activities, plannedWorkouts, deletePlannedWorkout,
    startWait, needReconnect, setStravaInfo,
    setUploadState, setDeepSyncState, queryClient, fetchActivityStreams,
  ]);

  // ── Strava: deep sync manual ─────────────────────────────────────────────

  const handleDeepSync = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) { toast.error('Sesión no válida'); return; }

    const { data: withoutStreams, error } = await supabase
      .from('activities')
      .select('id, strava_id')
      .eq('user_id', userId)
      .not('strava_id', 'is', null)
      .is('streams_data', null);

    if (error) { toast.error('Error al consultar los datos pendientes'); return; }

    const toSync = withoutStreams || [];
    if (toSync.length === 0) {
      toast.success('¡Todo perfecto! Todas tus actividades ya tienen sus datos completos.');
      return;
    }

    toast(`Descargando datos de ${toSync.length} actividades…`);
    setDeepSyncState(true, { current: 1, total: toSync.length });

    try {
      let hitRateLimit = false;
      for (let i = 0; i < toSync.length; i++) {
        setDeepSyncState(true, { current: i + 1, total: toSync.length });
        const res = await fetchActivityStreams(toSync[i].id, toSync[i].strava_id);
        if (res?.error === 'rate_limit') {
          hitRateLimit = true;
          break;
        }
        await new Promise(r => setTimeout(r, 100));
      }
      if (hitRateLimit) {
        toast('Sincronización pausada: Strava pide esperar unos minutos. Puedes continuar más tarde.');
      } else {
        toast.success('Datos y mapas completados.');
      }
    } catch (err) {
      console.error('Error en deep sync:', err);
      toast.error('La sincronización se detuvo por un error de conexión.');
    } finally {
      setDeepSyncState(false, null);
      queryClient.invalidateQueries({ queryKey: POWER_METER_KEY });
    }
  }, [fetchActivityStreams, setDeepSyncState, queryClient]);

  return {
    isStravaConnected,
    handleStravaSync,
    handleDeepSync,
    fetchActivityStreams,
    handleDisconnectStrava: disconnectStrava,
  };
}
