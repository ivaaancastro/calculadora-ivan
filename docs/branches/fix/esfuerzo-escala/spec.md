# Spec · Escala del esfuerzo del día

## 1. Identificación
- **ID:** `fix-esfuerzo-escala`
- **Título:** El «Esfuerzo del día» usa una sola escala
- **Autor:** Claude Code
- **Fecha:** 2026-11-30
- **Estado:** implementada (2026-11-30), D1 = B (0–100)

## 2. Objetivo
Que el hook que calcula el esfuerzo del día y la pantalla de Salud usen la misma escala.

## 3. Contexto y justificación
`useWellnessAnalytics.js` puntúa de 0 a 100 (`100 · (1 − e^(−carga/110))`). Salud lee esa cifra como 0–10
en tres sitios: el anillo (`ReadinessRings.jsx`, máximo 10), el estado (`strainInfo`, cortes 1/3/5/7/9) y el
banco de energía (`HealthPage.jsx`, gasto = puntuación / 10 × 80).

Reproducido con `src/__tests__/integration/healthEffortScale.test.jsx` (carga 50, recuperación 80):

| | Hoy | Correcto |
|---|---|---|
| Anillo | «37 de 10», lleno | «37 de 100» |
| Estado | Extremo | Moderado |
| Banco de energía | 0 | 50 |

Con una carga de 12 o más el banco de energía ya queda en 0 sea cual sea la recuperación, y con 5 o más
el estado es «Extremo».

## 4. Decisión del usuario

### D1 · Escala del esfuerzo: **B, 0–100** (elegida el 2026-11-30)
Misma escala que «Recuperación» y «Sueño». Se descartó 0–10. Sustituye a la línea «Esfuerzo del día, 0–10»
del glosario aprobado en B6.

| Estado | Esfuerzo | Carga (ayer + hoy), aprox. |
|---|---|---|
| Sin esfuerzo | < 10 | < 12 |
| Ligero | 10 – 29 | 12 – 39 |
| Moderado | 30 – 49 | 40 – 76 |
| Duro | 50 – 69 | 77 – 132 |
| Muy duro | 70 – 89 | 133 – 253 |
| Extremo | ≥ 90 | ≥ 254 |

## 5. Requisitos funcionales
- [x] RF-1: `effort.score` es un entero de 0 a 100; carga 0 → 0.
- [x] RF-2: el anillo tiene máximo 100 y sin decimales; los cortes de estado son 10/30/50/70/90; el banco de
  energía gasta `puntuación / 100 × 80`.
- [x] RF-4: el subtítulo y el glosario dicen «de 0 a 100».
- [x] RF-3: un solo juego de cortes de estado (se retiran `effort.label` y `effort.color` del hook, que nadie
  lee y repiten otros cortes).

## 6. Criterios de aceptación
- [x] El test de reproducción pasa («37 de 100», «Moderado», banco 50).
- [x] `npm run verify` en verde.
- [x] Comprobado en el navegador con `e2e/support/mockApp.js` a 390 y 1440 px, claro y oscuro.

## 7. Fuera de alcance (visto, sin tocar)
- El «esfuerzo del día» suma la carga de ayer y la de hoy.
- La fórmula (constante 110) y el 80 % del banco de energía no se recalibran; los cortes solo se multiplican por 10.

## 8. Diseño técnico
- **Hooks:** `src/hooks/useWellnessAnalytics.js`.
- **Componentes:** `pages/HealthPage.jsx`, `health/ReadinessRings.jsx`.
- **Utilidades:** `utils/glossary.js` (llega con el PR 2 de B6).
- **Datos:** la puntuación se calcula al vuelo; sin migraciones.

## 9. Pruebas
- **Integración:** `src/__tests__/integration/healthEffortScale.test.jsx`.
- **E2E:** sin casos nuevos.

---
Versión: 0.2.0 — 2026-11-30
