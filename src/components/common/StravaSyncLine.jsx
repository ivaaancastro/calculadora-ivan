import React from 'react';
import { useStravaView } from '../../hooks/useStravaView';
import { useAppStore } from '../../store/useAppStore';

/** Línea «Última sincronización hace X» con la insignia «Al día»; también avisa si hay que reconectar. */
export const StravaSyncLine = ({ className = '' }) => {
  const connected = useAppStore((s) => s.isStravaConnected);
  const view = useStravaView();
  if (!view.enabled || (!connected && view.kind !== 'reconnect')) return null;
  return (
    <p data-strava="sync-line" data-state={view.kind} className={`text-[12px] leading-4 text-ink-4 flex flex-wrap items-center gap-x-2 ${className}`}>
      <span>{view.text}</span>
      {view.badge && <span data-strava="badge" className="text-positive-ink font-semibold whitespace-nowrap">{view.badge}</span>}
    </p>
  );
};
