# Cifras del detalle de actividad con su margen y separador rectos

## 1. Identificación
- **ID:** `fix-cifras-detalle`
- **Autor:** sesión PM
- **Fecha:** 2026-12-01
- **Estado:** implementada (aprobada el 2026-12-01)

## 2. Objetivo
Que las cifras principales del detalle de actividad recuperen el margen entre columnas y un separador vertical recto.

## 3. Contexto
Visto en el simulador de iOS: «Tiempo» y «Velocidad media» salen con el texto pegado a un borde curvo.

Desde #178 (B5) cada cifra va envuelta en el disparador de la explicación (`INFO_POPOVER.area`: `block rounded-lg`). En `DetailHero.jsx`:
- el separador (`[&>*+*]:border-l`) cae en el disparador, redondeado, y se curva;
- la ficha es hija única del disparador, así que cumple `first:` y `last:` a la vez y pierde el margen lateral en todos los anchos.

El defecto está en `develop` y en la PR de versión #213; no en producción. El resto de usos del popover con contenido (`MetricLedger`, resumen semanal del calendario) no usa estilos por posición.

## 4. Requisitos
- [x] El separador entre cifras es una línea recta de toda la altura de la ficha.
- [x] Margen entre separador y texto: 8 px en móvil, 20 px desde `sm` y 16 px desde `lg`; sin margen exterior en la primera y la última.
- [x] En móvil los valores se leen enteros, también «12h 45m»: tamaño de cifra fluido entre 22 y 28 px (hoy 28 px fijos). Desde `sm` no cambia.
- [x] Cada cifra sigue abriendo su explicación (ratón, táctil y teclado), con su anillo de foco.

## 5. Criterios de aceptación
- [x] A 390 y 1440 px, en claro y oscuro, separadores rectos y ningún valor cortado.
- [x] Lint, tests, build y CI en verde.

## 6. Diseño técnico
- `src/components/activity/detail/DetailHero.jsx`: un contenedor por cifra, hijo directo de la rejilla, lleva separador y márgenes; el disparador queda dentro.
- `InfoPopover` no se modifica.

## 7. Pruebas
- **E2E (DOM):** `e2e/detail-layout.spec.js`: margen entre separador y texto, separador sin radio y valores sin recorte (`scrollWidth <= clientWidth`) con un tiempo de más de 10 h.
- **Integración:** `activityDetailInfoPopover.test.jsx` sigue pasando.

## 8. Notas
Sin cambios de datos, colores ni textos.
