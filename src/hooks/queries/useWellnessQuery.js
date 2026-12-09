/**
 * useWellnessQuery.js — Única consulta de `wellness_data` (últimos 180 días).
 *
 * Todas las pantallas comparten esta consulta (caché y petición en vuelo de
 * react-query). No depende de actividades ni de ajustes.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../supabase';

export const WELLNESS_DAYS = 180;
export const WELLNESS_KEY = ['wellness', WELLNESS_DAYS];

/** Solo las columnas con lector (las demás están vacías o solo se escriben). */
export const WELLNESS_COLS = [
  'date', 'hrv', 'sleep_secs', 'sleep_score', 'resting_hr', 'weight',
  'vo2max', 'readiness', 'ctl', 'atl', 'steps', 'spo2',
].join(',');

export async function fetchWellnessRows(days = WELLNESS_DAYS) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return [];

    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('wellness_data')
      .select(WELLNESS_COLS)
      .eq('user_id', session.user.id)
      .gte('date', sinceStr)
      .order('date', { ascending: true });

    if (error) {
      // 42P01 = tabla no creada aún (migración pendiente) — fallback silencioso
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        console.info('[wellness] wellness_data no existe aún — usando simulador');
        return [];
      }
      console.error('[wellness] fetchWellnessRows:', error);
      return [];
    }
    return data || [];
  } catch (e) {
    console.error('[wellness] fetchWellnessRows exception:', e);
    return [];
  }
}

export const useWellnessQuery = () =>
  useQuery({
    queryKey: WELLNESS_KEY,
    queryFn: () => fetchWellnessRows(),
    staleTime: 30 * 60 * 1000,
  });
