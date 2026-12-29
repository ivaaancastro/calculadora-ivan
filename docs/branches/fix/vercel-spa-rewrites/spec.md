# Spec — Reescritura de rutas de la SPA en Vercel

## Identificación
- **ID:** spec-vercel-spa-rewrites
- **Estado:** en curso (corrección de un fallo en producción detectado al verificar la release #262; el usuario aprobó seguir con lo necesario)
- **Carril:** `fast`

## Problema
Producción devuelve 404 al cargar directamente cualquier ruta distinta de `/` (`/strava-callback`, `/email-confirmado`, `/perfil`…): el repositorio no tiene `vercel.json` y Vercel no aplica el reenvío de la SPA. Strava redirige a `/strava-callback` y el correo de confirmación a `/email-confirmado`, así que ambos flujos fallan (también en la app de iOS, que usa la web de producción como retorno).

## Solución
`vercel.json` con una reescritura de todas las rutas a `/index.html`. Vercel sirve antes los ficheros estáticos (assets, `robots.txt`, iconos), por lo que no los afecta.

## Criterios
- `npm run verify` en verde.
- Tras desplegar (release a `main`, con aprobación del usuario): `/strava-callback` y `/email-confirmado` responden 200; `/assets/*` y `/robots.txt` siguen igual.
