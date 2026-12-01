import { useEffect, useRef, useState } from 'react';
import { clampSegment, nearestIndex, pinchDomain } from './chartSeries';

/** Píxeles a partir de los cuales pulsar y mover deja de ser un clic. */
const DRAG_MOUSE = 5;
const DRAG_TOUCH = 8;

const unit = (f) => Math.max(0, Math.min(1, f));

/**
 * Gestos sobre la pila de pistas (spec-detalle-actividad, RF10–RF13):
 *  - ratón: pasar mueve el cursor, arrastrar marca un tramo y lo amplía, doble clic restablece;
 *  - táctil: un dedo en horizontal recorre el cursor (en vertical desplaza la página) y dos
 *    amplían y desplazan el tramo;
 *  - teclado: ←/→ mueven el cursor, +/− amplían y Esc restablece.
 *
 * `plotRef` es la capa que mide el ancho útil; `xs`, los valores del eje de todas las muestras.
 */
export function useScrubZoom({ plotRef, xs, time, segment, cursor, zoom, pointAt }) {
    const [selection, setSelection] = useState(null); // [fracción inicial, fracción actual]
    const pointers = useRef(new Map());
    const gesture = useRef(null);
    const stack = useRef(null);

    // Con dos dedos, el navegador no debe desplazar ni ampliar la página.
    useEffect(() => {
        const el = stack.current;
        if (!el) return undefined;
        const block = (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
        el.addEventListener('touchmove', block, { passive: false });
        return () => el.removeEventListener('touchmove', block);
    }, []);

    const from = segment?.from ?? 0;
    const to = segment?.to ?? xs.length - 1;
    const x0 = xs[from];
    const x1 = xs[to];

    const fraction = (clientX) => {
        const rect = plotRef.current.getBoundingClientRect();
        return rect.width ? (clientX - rect.left) / rect.width : 0;
    };
    const valueAt = (f) => x0 + f * (x1 - x0);
    const indexAt = (f) => nearestIndex(xs, valueAt(unit(f)), from, to);
    const moveCursor = (index, options) => cursor.set(pointAt(index), options);
    const zoomTo = (a, b, options) => zoom.set(clampSegment(time, a, b), options);
    const reset = () => zoom.set(null, { immediate: true });
    const capture = (e) => e.currentTarget.setPointerCapture?.(e.pointerId);

    const onPointerDown = (e) => {
        const touch = e.pointerType === 'touch';
        if (!touch && e.button !== 0) return;
        // Un primer dedo nuevo descarta punteros que se hayan quedado sin soltar.
        if (e.isPrimary) pointers.current.clear();
        pointers.current.set(e.pointerId, e.clientX);

        if (pointers.current.size === 2) {
            const ids = [...pointers.current.keys()];
            gesture.current = { type: 'pinch', ids, values: ids.map((id) => valueAt(fraction(pointers.current.get(id)))) };
            setSelection(null);
            return;
        }
        if (pointers.current.size > 2) return;
        gesture.current = { type: touch ? 'touch' : 'mouse', x: e.clientX, y: e.clientY, f: unit(fraction(e.clientX)), moved: false };
        if (!touch) capture(e);
    };

    const onPointerMove = (e) => {
        if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, e.clientX);
        const g = gesture.current;

        if (g?.type === 'pinch') {
            const fingers = g.ids.map((id) => pointers.current.get(id));
            if (fingers.some((x) => x === undefined)) return;
            const domain = pinchDomain(g.values, fingers.map(fraction), [xs[0], xs[xs.length - 1]]);
            if (domain) zoomTo(nearestIndex(xs, domain[0]), nearestIndex(xs, domain[1]));
            return;
        }

        if (e.pointerType !== 'touch') {
            const f = unit(fraction(e.clientX));
            if (g?.type === 'mouse' && (g.moved || Math.abs(e.clientX - g.x) > DRAG_MOUSE)) {
                g.moved = true;
                setSelection([g.f, f]);
            }
            moveCursor(indexAt(f));
            return;
        }

        if (g?.type !== 'touch') return;
        const dx = Math.abs(e.clientX - g.x);
        if (!g.moved && dx > DRAG_TOUCH && dx > Math.abs(e.clientY - g.y)) {
            g.moved = true;
            capture(e);
        }
        if (g.moved) moveCursor(indexAt(fraction(e.clientX)));
    };

    const onPointerUp = (e) => {
        if (!pointers.current.delete(e.pointerId)) return;
        const g = gesture.current;
        if (g?.type === 'pinch') {
            // El dedo que queda no recorre el cursor: hay que levantarlo.
            if (pointers.current.size < 2) gesture.current = null;
            return;
        }
        gesture.current = null;
        setSelection(null);
        if (!g) return;
        if (g.type === 'mouse' && g.moved) {
            zoomTo(indexAt(g.f), indexAt(fraction(e.clientX)), { immediate: true });
        } else if (g.type === 'mouse' || (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) <= DRAG_TOUCH)) {
            moveCursor(indexAt(fraction(e.clientX)), { immediate: true });
        }
    };

    const onPointerCancel = (e) => {
        pointers.current.delete(e.pointerId);
        gesture.current = null;
        setSelection(null);
    };

    const onKeyDown = (e) => {
        // Atajos del navegador (zoom de página, «atrás»): no son de la gráfica.
        if (e.metaKey || e.ctrlKey || e.altKey) return undefined;
        const point = cursor.get();
        const inside = point && point.i >= from && point.i <= to;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            if (!inside) return moveCursor(from, { immediate: true });
            const dir = e.key === 'ArrowRight' ? 1 : -1;
            let next = nearestIndex(xs, xs[point.i] + (dir * (x1 - x0)) / 100, from, to);
            if (next === point.i) next = Math.max(from, Math.min(to, point.i + dir));
            return moveCursor(next, { immediate: true });
        }
        if (e.key === '+' || e.key === '-') {
            e.preventDefault();
            const factor = e.key === '+' ? 0.5 : 2;
            const center = inside ? xs[point.i] : (x0 + x1) / 2;
            const min = xs[0];
            const max = xs[xs.length - 1];
            const width = Math.min((x1 - x0) * factor, max - min);
            const share = x1 > x0 ? (center - x0) / (x1 - x0) : 0.5;
            const start = Math.max(min, Math.min(center - share * width, max - width));
            return zoomTo(nearestIndex(xs, start), nearestIndex(xs, start + width), { immediate: true });
        }
        if (e.key === 'Escape' && segment) {
            e.preventDefault();
            reset();
        }
        return undefined;
    };

    return {
        ref: stack,
        selection,
        handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onDoubleClick: reset, onKeyDown },
    };
}
