/**
 * InfoPopover (spec-popovers-info): el único popover de información. Anclado a su disparador,
 * flota en un portal sin mover la página. Recetas en infoPopoverClasses.js; la colocación, en
 * popoverPosition.js.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';
import { INFO_POPOVER as C } from './infoPopoverClasses.js';
import { intersectRects, popoverPosition } from './popoverPosition.js';

const HOVER_MS = 150;
/** Lo que dura la salida (`--dur-fast`); después se desmonta. */
const EXIT_MS = 120;
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Cierra el popover abierto: solo hay uno a la vez. */
let closeCurrent = null;

/** ¿Ha dejado de verse el ancla? Fuera del área, recortada por un contenedor con scroll u oculta. */
function isAnchorHidden(el, rect, area) {
  if (el.checkVisibility?.() === false) return true;
  if (!rect.width && !rect.height) return false; // sin medidas no se puede saber
  let seen = intersectRects(rect, area);
  for (let n = el.parentElement; seen && n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (s.overflowX !== 'visible' || s.overflowY !== 'visible') seen = intersectRects(seen, n.getBoundingClientRect());
  }
  return !seen;
}

/** La capa (ventana sin áreas seguras ni cabecera), recortada por la barra inferior si se ve. */
function usableArea(layer) {
  const { left, top, right, bottom } = layer.getBoundingClientRect();
  const dock = document.querySelector('[data-shell="dock"]')?.getBoundingClientRect();
  const floor = dock?.height ? Math.min(bottom, dock.top) : bottom;
  return { left, top, right, bottom: floor, width: right - left, height: floor - top };
}

const stop = (e) => e.stopPropagation();

/**
 * Sin `children` pinta el botón «?»; con `children`, todo el hijo es el disparador (sin icono).
 * `label` es el nombre accesible del disparador; `title`, el encabezado opcional del panel.
 * Con ratón, además, el botón «?» abre al pasar por encima.
 */
export function InfoPopover({ content, title, label = 'Más información', children }) {
  const [status, setStatus] = useState('closed'); // 'closed' | 'open' | 'closing'
  const [pinned, setPinned] = useState(false); // abierto a propósito (clic, toque o teclado)
  const triggerRef = useRef(null);
  const layerRef = useRef(null);
  const panelRef = useRef(null);
  const scrollRef = useRef(null);
  const arrowRef = useRef(null);
  const timerRef = useRef(null);
  const id = useId();
  const titleId = `${id}-title`;
  const bodyId = `${id}-body`;
  const open = status === 'open';

  const clearTimer = () => clearTimeout(timerRef.current);

  /** `restore` devuelve el foco al disparador si estaba dentro del panel. */
  const close = useCallback(({ restore = false } = {}) => {
    clearTimeout(timerRef.current);
    if (restore) {
      const active = document.activeElement;
      if (panelRef.current?.contains(active)) triggerRef.current?.focus({ preventScroll: true });
    }
    setStatus((s) => (s === 'open' ? 'closing' : s));
  }, []);

  const show = (byPress) => {
    clearTimer();
    setPinned(byPress);
    setStatus('open');
  };

  const toggle = () => {
    if (open && pinned) close({ restore: true });
    else show(true);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (status !== 'closing') return undefined;
    const t = setTimeout(() => setStatus('closed'), EXIT_MS);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    if (!open) return undefined;
    closeCurrent?.();
    closeCurrent = close;
    return () => {
      if (closeCurrent === close) closeCurrent = null;
    };
  }, [open, close]);

  // Cierre desde fuera: Escape, un toque fuera o el foco en otro control.
  useEffect(() => {
    if (!open) return undefined;
    const inside = (el) => triggerRef.current?.contains(el) || panelRef.current?.contains(el);
    let start = null;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      // En captura y sin propagar: dentro de un modal, Escape cierra solo el popover.
      e.preventDefault();
      e.stopPropagation();
      close({ restore: true });
    };
    const onPointerDown = (e) => {
      start = inside(e.target) ? null : { x: e.clientX ?? 0, y: e.clientY ?? 0 };
    };
    // Al soltar y sin arrastre: desplazar la página con el dedo no lo cierra.
    const onPointerUp = (e) => {
      if (start && Math.hypot((e.clientX ?? 0) - start.x, (e.clientY ?? 0) - start.y) < 10) close();
      start = null;
    };
    const onFocusIn = (e) => {
      if (!inside(e.target)) close();
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('focusin', onFocusIn, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointerup', onPointerUp, true);
      document.removeEventListener('focusin', onFocusIn, true);
    };
  }, [open, close]);

  // Colocar antes de pintar y seguir al ancla mientras esté abierto (scroll, tamaño, carrusel).
  useLayoutEffect(() => {
    if (!open) return undefined;
    let frame;
    const place = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      const scroll = scrollRef.current;
      if (!trigger || !panel || !scroll) return;
      const area = usableArea(layerRef.current);
      const anchor = trigger.getBoundingClientRect();
      if (isAnchorHidden(trigger, anchor, area)) {
        close({ restore: true });
        return;
      }
      const chrome = panel.offsetHeight - scroll.offsetHeight;
      const pos = popoverPosition({
        anchor,
        area,
        panel: { width: panel.offsetWidth, height: scroll.scrollHeight + chrome },
      });
      panel.dataset.side = pos.side;
      panel.style.left = `${pos.left}px`;
      panel.style.top = `${pos.top}px`;
      panel.style.transformOrigin = `${pos.arrow}px ${pos.side === 'top' ? '100%' : '0%'}`;
      scroll.style.maxHeight = `${Math.max(0, pos.maxHeight - chrome)}px`;
      arrowRef.current.style.left = `${pos.arrow}px`;
    };
    const follow = () => {
      place();
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [open, close]);

  useLayoutEffect(() => {
    if (open && pinned) panelRef.current?.focus({ preventScroll: true });
  }, [open, pinned]);

  const hover = children
    ? {}
    : {
        onPointerEnter: (e) => {
          if (e.pointerType !== 'mouse') return;
          clearTimer();
          if (!open) timerRef.current = setTimeout(() => show(false), HOVER_MS);
        },
        onPointerLeave: (e) => {
          if (e.pointerType !== 'mouse') return;
          clearTimer();
          if (open && !pinned) timerRef.current = setTimeout(() => close(), HOVER_MS);
        },
      };

  const onPanelKeyDown = (e) => {
    e.stopPropagation();
    if (e.key !== 'Tab') return;
    const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
    const active = document.activeElement;
    const leaving = e.shiftKey
      ? active === panelRef.current || active === items[0]
      : items.length === 0 || active === items[items.length - 1];
    if (!leaving) return;
    // Hacia delante no se cancela: el navegador sigue desde el disparador.
    if (e.shiftKey) e.preventDefault();
    triggerRef.current.focus({ preventScroll: true });
    close();
  };

  const triggerProps = {
    ref: triggerRef,
    'aria-label': label,
    'aria-expanded': open,
    'aria-controls': open ? id : undefined,
    'data-info-trigger': '',
    onClick: toggle,
  };

  return (
    <>
      {children ? (
        <div
          {...triggerProps}
          role="button"
          tabIndex={0}
          className={C.area}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            toggle();
          }}
        >
          {children}
        </div>
      ) : (
        <button {...triggerProps} {...hover} type="button" className={C.button}>
          <HelpCircle size={14} className={C.icon} aria-hidden="true" />
        </button>
      )}

      {status !== 'closed' &&
        createPortal(
          <div ref={layerRef} data-info-popover="" data-state={open ? 'open' : 'closed'} className={C.layer}>
            <div
              {...hover}
              ref={panelRef}
              id={id}
              role="dialog"
              aria-labelledby={title ? titleId : undefined}
              aria-label={title ? undefined : label}
              aria-describedby={bodyId}
              aria-hidden={open ? undefined : true}
              tabIndex={-1}
              data-state={open ? 'open' : 'closed'}
              className={C.panel}
              // Los eventos de React atraviesan el portal: no deben llegar a lo que rodea al disparador.
              onClick={stop}
              onMouseDown={stop}
              onPointerDown={stop}
              onPointerUp={stop}
              onTouchStart={stop}
              onTouchMove={stop}
              onTouchEnd={stop}
              onKeyDown={onPanelKeyDown}
            >
              <span ref={arrowRef} className={C.arrow} aria-hidden="true" />
              <div ref={scrollRef} className={C.scroll}>
                {title && (
                  <div id={titleId} className={C.title}>
                    {title}
                  </div>
                )}
                <div id={bodyId} className={C.body}>
                  {content}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
