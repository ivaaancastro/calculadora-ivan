# Tareas — fix/cierre-pendientes

Aprobado el 2026-12-14: D1–D3 = A, D4 = B, D5 = B, D6 = A.

## Fase 1 — Gemini
- [x] Código y configuración (`.env.example`, `src/main.jsx`, `playwright.config.js`)
- [x] Documentación vigente (README, como-contribuir, servicios, arquitectura)

## Fase 2 — Etiquetas
- [x] Motor, `PowerProfileCard` e import sin uso
- [x] Test unitario

## Fase 3 — Atribución de Garmin
- [ ] Comprobar `icu_garmin_*` con la cuenta del propietario (pendiente; el código ya es seguro sin ello)
- [x] Consulta del atleta y lógica de texto
- [x] Salud, VO₂max del dispositivo y Perfil
- [x] mockApp, E2E de DOM y unitarios

## Cierre
- [x] `npm run verify`
- [x] Navegador (Chromium de Playwright, datos simulados) a 320, 390 y 1440 px, claro y oscuro
- [x] CHANGELOG, MEMORY y PR a `develop` (sin mergear)
