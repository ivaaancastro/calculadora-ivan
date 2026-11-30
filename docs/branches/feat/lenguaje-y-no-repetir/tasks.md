# B6 · Tareas

Spec y plan aprobados por el usuario (2026-11-30) con D1–D8 en la opción A. Tras cada PR se para y se informa.

## PR 1 · Fallos (RF-1)
- [x] Visor y calendario: tipo de la sesión planificada en español (icono, color, título)
- [x] Mock de planificadas: `title` → `name`
- [x] Cadencia de carrera igual en cifra, gráficas y vueltas
- [x] Zonas de potencia en español desde `POWER_ZONES`
- [x] Comprobar la diferencia de medias cabecera/gráfica
- [x] `npm run verify`, capturas, CHANGELOG, MEMORY, PR a `develop`

Notas:
- «Workout» es «Otro» en el planificador (`planSport`/`planTypeLabel`); el nombre automático antiguo «Plan <tipo>» se trata como sin nombre (`planName`).
- Medias cabecera/gráfica: la cabecera sale del resumen de la actividad y la gráfica de las series; en los datos simulados se generan por separado. No hay cambio de código; con datos reales (paradas en la velocidad) no se ha podido comprobar.
- Visto y no tocado (ya estaba): en móvil el visor del Calendario se abre fuera de pantalla; por eso no hay capturas suyas a 390 px.

## PR 2 · Glosario y nombres (RF-2, RF-3, RF-8)
- [x] `utils/glossary.js` y trinquete de nombres (sustituye a `activityMetricDescriptions.js`)
- [x] Navegación, CTL/ATL/TSB, rampa, ratio
- [x] Salud, detalle, Potencia y Perfil (zonas, unidades, textos)
- [x] Textos esperados de pruebas y `docs/design/forma.md`

Verificado: `npm run verify`; E2E local de dashboard, metrics, intervals-sync, carga, detail-by-sport, mobile
y layout (138 pasan, 8 omitidos); capturas antes/después a 390 y 1440 px, claro y oscuro. La cabecera del
detalle ahora parte la etiqueta en dos líneas en vez de cortarla («Velocidad media» a 390 px).

Fuera de alcance, por ver: las zonas de ritmo siguen en inglés («Zone 1»…); `coachInsights` compara beneficios
(«Umbral», «VO2 Max») que el motor no produce (previo); la landing no se toca.

Revisión del PR 205: la barra inferior cabe de 320 a 390 px (lo mide `layout.spec.js`); el planificador usa
`HR_ZONE_SHORT` (`zones.js`), en el mismo orden que los nombres de zona; las filas del detalle ya no se cortan.
Fallo previo sin corregir: `useWellnessAnalytics` da el esfuerzo del día en 0–100 y `HealthPage` y el anillo lo
tratan como 0–10; se retiró el rótulo «De 0 a 10» hasta arreglarlo. También previos a 320 px: las cifras grandes
de la cabecera del detalle y los títulos de las tarjetas de Inicio se cortan.

## PR 3 · No repetir y explicar (RF-4, RF-5, RF-6)
- [ ] R1–R7
- [ ] VFC solo en Salud, sin «Estrés» calculado
- [ ] Popovers desde el glosario

## PR 4 · Gráfica de la Forma (RF-7)
- [ ] Panel propio con eje visible, línea 0 y banda óptima
