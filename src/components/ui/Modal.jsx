/**
 * Modal (spec-rediseno-02-c2, 6.2; PR 6). Las recetas están en modalClasses.js. Va en un portal a `document.body`:
 * un ancestro con `transform` (el carril de MobileSwipePager) haría de bloque contenedor del `fixed` y lo sacaría
 * de la pantalla (fix/ui-menores). Sin `document` (render de servidor y pruebas estáticas) se pinta en línea.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { modalRecipe } from './modalClasses.js';

/** Modales abiertos, del más antiguo al más reciente: Escape solo cierra el de arriba. */
const stack = [];
let saved = null;

/**
 * Bloquea el desplazamiento del documento mientras haya un modal abierto (D4 b). Si había barra de
 * desplazamiento, `scrollbar-gutter: stable` conserva su hueco para que el fondo no se mueva.
 */
function lockScroll() {
  const el = document.documentElement;
  const hadScrollbar = window.innerWidth > el.clientWidth;
  saved = { overflow: el.style.overflow, gutter: el.style.scrollbarGutter };
  el.style.overflow = 'hidden';
  if (hadScrollbar) el.style.scrollbarGutter = 'stable';
}

function unlockScroll() {
  const el = document.documentElement;
  el.style.overflow = saved.overflow;
  el.style.scrollbarGutter = saved.gutter;
  saved = null;
}

/**
 * Fondo fijo y panel con `role="dialog"`, `aria-modal` y `aria-labelledby` (el `id` del título).
 * Con `closeOnBackdrop`, tocar fuera del panel llama a `onClose`, como ya hacían el acceso y el visor.
 * Abierto, Escape llama a `onClose` y el fondo no se desplaza (D4 b).
 */
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Con `trapFocus` (opt-in, solo el acceso): al abrir, el foco pasa al primer campo; Tab y
 * Mayús+Tab no salen del diálogo; al cerrar, el foco vuelve a quien lo abrió.
 */
export function Modal({ open, onClose, variant, labelledBy, closeOnBackdrop = false, trapFocus = false, children }) {
  const r = modalRecipe(variant);
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const entry = {};
    if (stack.length === 0) lockScroll();
    stack.push(entry);
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === entry) onCloseRef.current?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stack.splice(stack.indexOf(entry), 1);
      if (stack.length === 0) unlockScroll();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !trapFocus) return undefined;
    const panel = panelRef.current;
    const opener = document.activeElement;
    const items = () => [...panel.querySelectorAll(FOCUSABLE)];
    (panel.querySelector('input, select, textarea') ?? items()[0] ?? panel).focus();
    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return;
      const list = items();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus();
    };
  }, [open, trapFocus]);

  // Teclado en móvil: la altura visible (visualViewport) limita el panel y el campo enfocado se centra.
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    const vv = window.visualViewport;
    const sync = () => { if (vv) root.style.setProperty('--vv-h', `${Math.round(vv.height)}px`); };
    const onFocusIn = (e) => {
      if (!panelRef.current?.contains(e.target) || !e.target.matches?.('input,select,textarea')) return;
      setTimeout(() => e.target.scrollIntoView?.({ block: 'center' }), 250);
    };
    sync();
    vv?.addEventListener('resize', sync);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      vv?.removeEventListener('resize', sync);
      document.removeEventListener('focusin', onFocusIn);
      root.style.removeProperty('--vv-h');
    };
  }, [open]);

  if (!open) return null;
  const node = (
    <div className={r.backdrop} style={r.style} onClick={closeOnBackdrop ? onClose : undefined}>
      {r.layer && <div className={r.layer} />}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={r.panel}
        onClick={closeOnBackdrop ? (e) => e.stopPropagation() : undefined}
      >
        {children}
      </div>
    </div>
  );
  return typeof document === 'undefined' ? node : createPortal(node, document.body);
}
