import React, { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { MobileSwipePager } from '../layout/MobileSwipePager';
import { MAIN_TABS } from '../../utils/mainTabs';
import { useMediaQuery } from '../../hooks/useMediaQuery';

// Mismo corte que `md:` de Tailwind.
const DESKTOP_QUERY = '(min-width: 768px)';

const whenIdle = (fn) => {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: 1500 });
    return () => window.cancelIdleCallback?.(id);
  }
  const id = setTimeout(fn, 300);
  return () => clearTimeout(id);
};

/**
 * Carrusel móvil: monta cada pestaña en su primera visita y la mantiene montada (conserva
 * estado y scroll). Las no visitadas ocupan su hueco vacío para que el gesto de deslizar
 * no cambie. En reposo se precalienta la vecina para que no entre en blanco al deslizar.
 */
function MobileTabs({ activeIndex, onChangeTab, views }) {
  const [visited, setVisited] = useState(() => new Set([activeIndex]));
  if (!visited.has(activeIndex)) setVisited(new Set(visited).add(activeIndex));

  useEffect(() => {
    return whenIdle(() => {
      setVisited((prev) => {
        const next = new Set(prev);
        [activeIndex - 1, activeIndex + 1].forEach((i) => {
          if (i >= 0 && i < MAIN_TABS.length) next.add(i);
        });
        return next.size === prev.size ? prev : next;
      });
    });
  }, [activeIndex]);

  return (
    <MobileSwipePager activeIndex={activeIndex} onChangeTab={onChangeTab}>
      {MAIN_TABS.map((t, i) => (
        <React.Fragment key={t.path}>{visited.has(i) ? views[t.view] : null}</React.Fragment>
      ))}
    </MobileSwipePager>
  );
}

/**
 * Las 5 pestañas principales: carrusel táctil en móvil y rutas estándar en escritorio,
 * generados desde la misma lista (MAIN_TABS). Solo se monta la variante activa.
 * `views` mapea cada `view` a su elemento.
 */
export function MainTabsView({ activeIndex, onChangeTab, views }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  if (isDesktop) {
    return (
      <Routes>
        {MAIN_TABS.map((t) => (
          <Route key={t.path} path={t.path} element={views[t.view]} />
        ))}
      </Routes>
    );
  }
  return <MobileTabs activeIndex={activeIndex} onChangeTab={onChangeTab} views={views} />;
}
