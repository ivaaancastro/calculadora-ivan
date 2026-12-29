# Spec — Etiqueta «FTP estimado» cortada en el perfil de potencia

Estado: **aprobada** por el usuario (2026-12-28: «vayamos primero con todo lo que puedas hacer tú»).

## Problema
En Rendimiento > Potencia, la última etiqueta del eje X del perfil de potencia («FTP estimado») sobresale 2 px de la gráfica a 390 y a 1440 px y queda recortada.

## Requisito
- RF-1: la etiqueta cabe entera dentro de la gráfica (≥ 4 px de margen) a 390 y 1440 px.
- RF-2: sin cambios en el resto de las gráficas.

## Cambio
`PowerProfileCard.jsx`: `padding={{ left: 0, right: 36 }}` en el eje X. Medido: etiqueta a 336 px con la gráfica acabando en 345 (390 px) y a 879 con 888 (1440 px).

## Prueba
`e2e/fitness-layout.spec.js` (escritorio y móvil): falla sin el cambio (347 > 341) y pasa con él.

## Fuera de alcance
Cargar Inter en el E2E (necesita incluir el archivo de la fuente en el repositorio): queda a decisión del usuario.
