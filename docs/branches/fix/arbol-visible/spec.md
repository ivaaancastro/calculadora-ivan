# Spec — Montar solo el árbol de UI visible (B8a · P2)

## 1. Identificación
- Rama: `fix/arbol-visible` (desde `develop`). Tipo: `perf`.
- Origen: informe B8a (`docs/branches/docs/auditoria-datos/informe.md`), recorte P2, aprobado por el usuario.
- Archivos principales: `src/components/dashboard/MainTabsView.jsx`, `src/components/layout/MobileSwipePager.jsx` (sin cambios de comportamiento), nuevo `src/hooks/useMediaQuery.js`.

## 2. Objetivo
Reducir el coste de arranque (render, efectos, consultas y gráficas) montando solo lo que se ve:
1. Una sola variante: móvil (< 768 px) **o** escritorio (≥ 768 px), no las dos a la vez.
2. En móvil, cada pestaña se monta en su **primera visita** y después se mantiene montada (conserva estado, scroll y filtros).

## 3. Contexto y justificación
Hoy `MainTabsView` renderiza siempre el carrusel móvil (las 5 pestañas) y las rutas de escritorio, ocultando una con `hidden md:block` / `block md:hidden` (CSS). En cualquier viewport se montan 5 + 1 vistas: seis veces las gráficas, efectos y suscripciones de TanStack Query. En escritorio `<Routes>` ya monta solo la pestaña activa; el desperdicio es el carrusel oculto (5 vistas) y, en móvil, la copia de escritorio (1 vista) más las 4 pestañas no visitadas.

## 4. Requisitos funcionales
- RF-1: la variante se elige con `matchMedia('(min-width: 768px)')` (mismo corte que `md:` de Tailwind), reactiva a cambios (rotar, redimensionar).
- RF-2: en escritorio solo se renderiza `<Routes>`; en móvil solo el `MobileSwipePager`.
- RF-3: en móvil, una pestaña se monta cuando su índice es el activo por primera vez. Las ya visitadas siguen montadas aunque no estén activas.
- RF-4: las pestañas sin visitar ocupan su hueco en el carrusel (misma anchura y altura) con contenido vacío, para que el swipe y el `translateX(-índice*100%)` no cambien. El número de hijos del pager sigue siendo 5.
- RF-5: al llegar a una pestaña con swipe, la pestaña destino se monta al confirmarse el cambio (`activeIndex`). Para que no entre en blanco durante la animación de 0,32 s, la pestaña adyacente (índice ±1) se precalienta tras el primer render en reposo (ver riesgo R1).
- RF-6: sin cambios visibles, de rutas ni de API de `MainTabsView` (`activeIndex`, `onChangeTab`, `views`).

## 5. Criterios de aceptación
- CA-1: en 390 px el DOM contiene la vista de la pestaña activa y no contiene las demás hasta visitarlas; en 1440 px contiene solo la activa y ningún `MobileSwipePager`.
- CA-2: tras visitar A → B → A, B sigue montada (estado conservado, p. ej. un filtro o el scroll).
- CA-3: swipe entre pestañas sin cambios (umbral, rubber-band, bloqueo de clics, `[data-no-swipe]`); sin parpadeo en blanco.
- CA-4: `npm run verify` en verde; E2E locales de los specs afectados en verde; CI < 5 min.
- CA-5: revisión visual a 390 y 1440 px, en claro y oscuro, sin diferencias.
- CA-6: número de elementos `[data-chart]`/gráficas montados al arrancar medido antes/después (lo anotamos en el PR).

## 6. Diseño técnico
- `useMediaQuery(query)`: `useSyncExternalStore` sobre `matchMedia`, con respaldo a escritorio si `matchMedia` falta (SSR/tests con `renderToStaticMarkup`).
- `MainTabsView`:
  - `isDesktop = useMediaQuery('(min-width: 768px)')`.
  - Rama escritorio: `<Routes>` como hoy, sin contenedores `hidden`.
  - Rama móvil: `visited` = conjunto en `useState`/`useRef` que añade `activeIndex` durante el render (patrón «derivar estado» con `setState` condicional, o `useMemo` sobre un ref); cada hijo del pager es `visited.has(i) ? views[t.view] : null`.
  - Se retiran las clases `block md:hidden` / `hidden md:block`.
- `MobileSwipePager` no cambia: ya envuelve cada hijo en su hueco de tamaño fijo, así que un hijo `null` conserva el layout.
- Al pasar de escritorio a móvil (o al revés) la variante se remonta: se pierde el estado local de la vista, aceptable y poco frecuente (rotación en tablets). En móvil el conjunto `visited` se reinicia al índice activo.

## 7. Pruebas
- Unitaria (`mainTabs.test.jsx`, reescrita): con `matchMedia` simulado, móvil monta solo la activa y escritorio solo su ruta; visitada → permanece; no visitadas → vacías.
- Unitaria de `useMediaQuery`.
- E2E (sin cambios de lógica, a ejecutar): `dashboard`, `layout`, `mobile`, `calendar`, `stats`, `summaries-layout`, `popovers`, `wellness-una-consulta`. Añadir en `mobile.spec.js` una prueba: el DOM de 390 px solo tiene la pestaña activa y tras deslizar a la siguiente aparece, y la anterior permanece.
- Revisión visual en el navegador integrado a 390 y 1440 px, claro y oscuro.

## 8. Notas y riesgos
- R1: montar la pestaña al llegar hace que su primer render (gráficas, datos ya en caché) ocurra durante la animación y pueda dar un tirón. Mitigación: precalentar la adyacente con `requestIdleCallback` (con `setTimeout` de respaldo), lo que mantiene el grueso del ahorro (se montan 2 de 5 al inicio, no 6). Alternativa si el PM prefiere el mínimo absoluto: sin precalentar.
- R2: E2E que cuenten o busquen elementos de pestañas no visitadas en móvil fallarán; se ajustan para navegar primero (se detectan al correrlos).
- R3: el bug conocido del Calendario móvil (visor y planificador fuera de pantalla dentro del carrusel) no se toca.
- Fuera de alcance: P3 (streams en su query) y P4 (columnas de streams).
