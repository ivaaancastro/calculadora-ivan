# Documentación de servicios y API

## 1. Cliente Supabase — `src/supabase.js`

Instancia única de `@supabase/supabase-js` creada con `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.

## 2. Edge Function — `supabase/functions/intervals-proxy`

Proxy a Intervals.icu para sincronización de datos de entrenamiento y bienestar.

## 3. Variables de entorno requeridas

| Variable | Descripción | Obligatoria |
|----------|-------------|-------------|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase | Sí |
| `VITE_SUPABASE_KEY` | Clave pública (anon) de Supabase | Sí |

---
Versión: 0.1.0 — 2026-11-05