import { useEffect, useRef, useState } from 'react';

const THRESHOLD = 70;

/**
 * Tirar hacia abajo desde lo alto de la página para actualizar (solo táctil). El botón
 * «Sincronizar» es la alternativa visible. `enabled=false` desactiva el gesto.
 */
export function usePullToRefresh(onRefresh, enabled = true) {
  const [pull, setPull] = useState(0);
  const start = useRef(null);
  const dist = useRef(0); // distancia al vuelo: el estado puede ir un render por detrás del dedo
  const cb = useRef(onRefresh);
  useEffect(() => { cb.current = onRefresh; }, [onRefresh]);

  useEffect(() => {
    if (!enabled) return undefined;
    const onStart = (e) => {
      start.current = window.scrollY <= 0 ? e.touches[0].clientY : null;
    };
    const onMove = (e) => {
      if (start.current == null) return;
      const dy = e.touches[0].clientY - start.current;
      dist.current = dy > 0 ? Math.min(dy, THRESHOLD * 1.5) : 0;
      setPull(dist.current);
    };
    const onEnd = () => {
      if (start.current != null && dist.current >= THRESHOLD) cb.current?.();
      start.current = null;
      dist.current = 0;
      setPull(0);
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [enabled]);

  return { pull, ready: pull >= THRESHOLD };
}
