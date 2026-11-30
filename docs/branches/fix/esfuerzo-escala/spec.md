# Spec · Escala del esfuerzo del día

## 1. Identificación
- **ID:** `fix-esfuerzo-escala`
- **Título:** El «Esfuerzo del día» usa una sola escala
- **Autor:** Claude Code
- **Fecha:** 2026-11-30
- **Estado:** pendiente de aprobación (D1)

## 2. Objetivo
Que el hook que calcula el esfuerzo del día y la pantalla de Salud usen la misma escala.

## 3. Contexto y justificación
`useWellnessAnalytics.js` puntúa de 0 a 100 (`100 · (1 − e^(−carga/110))`). Salud lee esa cifra como 0–10
en tres sitios: el anillo (`ReadinessRings.jsx`, máximo 10), el estado (`strainInfo`, cortes 1/3/5/7/9) y el
banco de energía (`HealthPage.jsx`, gasto = puntuación / 10 × 80).

Reproducido con `src/__tests__/integration/healthEffortScale.test.jsx` (carga 50, recuperación 80):

| | Hoy | Correcto (opción A) |
|---|---|---|
| Anillo | «37 de 10», lleno | «3,7 de 10» |
| Estado | Extremo | Moderado |
| Banco de energía | 0 | 50 |

Con una carga de 12 o más el banco de energía ya queda en 0 sea cual sea la recuperación, y con 5 o más
el estado es «Extremo».

## 4. Decisión del usuario

### D1 · Escala del esfuerzo
- **A (recomendada): 0–10 con un decimal.** Solo cambia el hook. El anillo, los estados, el banco de energía
  y el glosario de B6 (aprobado: «Esfuerzo del día, de 0 a 10») ya están en esta escala.
- **B: 0–100.** Cambian el anillo, los cortes de estado, el banco de energía, el subtítulo y el glosario, y
  contradice lo aprobado en B6. Se parece más a «Recuperación» y «Sueño», que van de 0 a 100.

Con A, la carga necesaria para cada estado:

| Estado | Esfuerzo | Carga (ayer + hoy), aprox. |
|---|---|---|
| Sin esfuerzo / Muy ligero | < 1 | < 12 |
| Ligero | 1 – 2,9 | 12 – 39 |
| Moderado | 3 – 4,9 | 40 – 76 |
| Duro | 5 – 6,9 | 77 – 132 |
| Muy duro | 7 – 8,9 | 133 – 253 |
| Extremo | ≥ 9 | ≥ 254 |

## 5. Requisitos funcionales
- [ ] RF-1: `effort.score` está en la escala de D1; carga 0 → 0; nunca pasa del máximo.
- [ ] RF-2: anillo, estado y banco de energía concuerdan con esa cifra.
- [ ] RF-3: un solo juego de cortes de estado (se retiran `effort.label` y `effort.color` del hook, que nadie
  lee y repiten otros cortes).

## 6. Criterios de aceptación
- [ ] El test de reproducción pasa (con A: «3,7 de 10», «Moderado», banco 50).
- [ ] `npm run verify` en verde.
- [ ] Comprobado en el navegador con `e2e/support/mockApp.js` a 390 y 1440 px, claro y oscuro.

## 7. Fuera de alcance (visto, sin tocar)
- El «esfuerzo del día» suma la carga de ayer y la de hoy.
- La fórmula (constante 110), los cortes de estado y el 80 % del banco de energía no se recalibran.

## 8. Diseño técnico
- **Hooks:** `src/hooks/useWellnessAnalytics.js`.
- **Componentes:** ninguno con A.
- **Datos:** la puntuación se calcula al vuelo; sin migraciones.

## 9. Pruebas
- **Integración:** `src/__tests__/integration/healthEffortScale.test.jsx`.
- **E2E:** sin casos nuevos.

---
Versión: 0.1.0 — 2026-11-30
