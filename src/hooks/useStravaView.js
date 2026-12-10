import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { stravaSyncView, STRAVA_ENABLED } from '../utils/stravaState';

/** Estado visible de Strava; se recalcula cada 30 s para que «hace X min» y la espera avancen. */
export function useStravaView() {
  const status = useAppStore((s) => s.stravaStatus);
  const lastSyncAt = useAppStore((s) => s.stravaLastSyncAt);
  const waitUntil = useAppStore((s) => s.stravaWaitUntil);
  const unavailable = useAppStore((s) => s.stravaUnavailable);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  return { ...stravaSyncView({ status, lastSyncAt, waitUntil, now }), unavailable, enabled: STRAVA_ENABLED };
}
