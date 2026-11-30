import React, { useEffect } from 'react';
import { Polyline, useMap } from 'react-leaflet';
import { useCursorStore, useZoom } from './cursorStore';
import { nearestOnRoute } from './routeNearest';

/** Distancia (px) a la que el ratón o un toque «están sobre la ruta». */
const REACH_MOUSE = 30;
const REACH_TOUCH = 24;

/**
 * Mapa → gráficas (spec-detalle-actividad, RF7; D6): pasar o tocar sobre la ruta mueve el cursor.
 * En táctil, un arrastre que empieza sobre la ruta la recorre; fuera de ella desplaza el mapa.
 * El zoom con dos dedos no cambia. `route` es `{ times, pointAt }`, alineado con `coords`.
 */
export function RouteSync({ coords, route }) {
    const map = useMap();
    const cursor = useCursorStore();

    useEffect(() => {
        const container = map.getContainer();
        let projected = null;
        let finger = null; // puntero táctil que está recorriendo la ruta

        const invalidate = () => { projected = null; };
        const follow = (target, maxDistance, options) => {
            projected ||= coords.map((c) => (c ? map.latLngToContainerPoint(c) : null));
            const index = nearestOnRoute(projected, target, { maxDistance, times: route.times, prevTime: cursor.get()?.rawTime ?? null });
            if (index >= 0) cursor.set(route.pointAt(index), options);
            return index >= 0;
        };

        const onMouseMove = (e) => {
            if (finger === null && !map.dragging.moving()) follow(e.containerPoint, REACH_MOUSE);
        };
        const onClick = (e) => follow(e.containerPoint, REACH_MOUSE, { immediate: true });

        const release = () => {
            if (finger === null) return;
            finger = null;
            map.dragging.enable();
        };
        // En captura: Leaflet empieza a arrastrar con `touchstart`, que llega después.
        const onPointerDown = (e) => {
            if (e.pointerType !== 'touch') return;
            if (!e.isPrimary) return release();
            release();
            if (e.target.closest?.('.leaflet-control-container')) return undefined;
            if (follow(map.mouseEventToContainerPoint(e), REACH_TOUCH)) {
                finger = e.pointerId;
                map.dragging.disable();
            }
            return undefined;
        };
        const onPointerMove = (e) => {
            if (e.pointerId === finger) follow(map.mouseEventToContainerPoint(e), Infinity);
        };
        const onPointerEnd = (e) => { if (e.pointerId === finger) release(); };

        map.on('move zoom viewreset resize', invalidate);
        map.on('mousemove', onMouseMove);
        map.on('click', onClick);
        container.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerEnd);
        window.addEventListener('pointercancel', onPointerEnd);
        return () => {
            release();
            map.off('move zoom viewreset resize', invalidate);
            map.off('mousemove', onMouseMove);
            map.off('click', onClick);
            container.removeEventListener('pointerdown', onPointerDown, true);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerEnd);
            window.removeEventListener('pointercancel', onPointerEnd);
        };
    }, [map, cursor, coords, route]);

    return null;
}

/** El recorrido: con las gráficas ampliadas, el tramo se resalta y el resto se atenúa (RF15). */
export function RouteLines({ coords, color, halo, synced }) {
    const zoom = useZoom();
    const segment = synced && zoom && zoom.to < coords.length ? zoom : null;
    return (
        <>
            <Polyline positions={coords} interactive={false} pathOptions={{ color: halo, weight: 6, opacity: 0.3 }} />
            <Polyline positions={coords} interactive={false} pathOptions={{ color, weight: 3, opacity: segment ? 0.35 : 1 }} />
            {segment && (
                <Polyline
                    positions={coords.slice(segment.from, segment.to + 1)}
                    interactive={false}
                    // Propiedad y no `pathOptions`: Leaflet solo pone la clase al crear el trazo.
                    className="route-segment"
                    pathOptions={{ color, weight: 6, opacity: 1 }}
                />
            )}
        </>
    );
}
