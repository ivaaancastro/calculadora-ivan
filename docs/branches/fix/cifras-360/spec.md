# Spec — Cifras del detalle cortadas a 320 y 360 px

Estado: **aprobada** por el usuario (2026-12-15), como PR aparte del E2E sin contenedor.

## Problema
En el héroe del detalle, la duración («12h 45m») se corta con puntos suspensivos en pantallas estrechas con Inter real:
- 360 px: 90 px de texto en una celda de 87 px.
- 320 px: 90 px en una celda de 74 px.
- 390 px cabe justo (97 de 97 px, sin margen).
Las pruebas E2E no lo veían: bloquean Google Fonts y medían con la fuente del sistema, más estrecha.

## Requisito
- RF-1: con Inter, ninguna cifra del héroe se corta a 320, 360 y 390 px, ni con «99h 59m».
- RF-2: sin cambios a partir de `sm` (640 px) ni en el resto de la interfaz.

## Cambio
`DetailHero.jsx`: tamaño de la cifra de `clamp(22px,6.1vw,28px)` a `clamp(17px,5.4vw,28px)`.

## Medidas (Inter real, escritorio de Playwright con viewport estrecho; texto/celda en px)
| Ancho | Antes | Después |
|-------|-------|---------|
| 320 | 90/74 cortada | 71/71 |
| 360 | 90/87 cortada | 80/80 |
| 390 | 97/97 | 86/86 |

## Fuera de alcance
Hacer que el E2E cargue Inter (queda como mejora aparte): hoy sigue midiendo con la fuente sustituta.
