import { useSyncExternalStore } from 'react';

/**
 * Suscripción reactiva a una media query. Sin `matchMedia` (SSR, pruebas de render
 * estático) devuelve `fallback`.
 */
export function useMediaQuery(query, fallback = true) {
  const subscribe = (cb) => {
    try {
      const mq = window.matchMedia?.(query);
      if (!mq) return () => {};
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    } catch {
      return () => {};
    }
  };
  const getSnapshot = () => {
    try {
      const mq = window.matchMedia?.(query);
      return mq ? mq.matches : fallback;
    } catch {
      return fallback;
    }
  };
  return useSyncExternalStore(subscribe, getSnapshot, () => fallback);
}
