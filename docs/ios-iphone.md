# Instalar Forma en tu iPhone (fase 3)

Requisitos: Xcode, un iPhone con cable (o red local), tu Apple ID (gratuito). La app firmada con un Apple ID gratuito **caduca a los 7 días**: se reinstala desde Xcode con el mismo botón.

## Antes (una vez)
1. En el iPhone: Ajustes → Privacidad y seguridad → **Modo de desarrollador** → activar y reiniciar.
2. Crea `.env` en la raíz del proyecto con solo valores públicos:
   ```
   VITE_SUPABASE_URL=…
   VITE_SUPABASE_KEY=…
   VITE_STRAVA_CLIENT_ID=…
   VITE_STRAVA_REDIRECT_URI=https://forma-app-ivan.vercel.app/strava-callback
   ```
   Nunca `VITE_STRAVA_CLIENT_SECRET` ni claves de Gemini: todo `VITE_*` acaba dentro de la app.

## Cada vez que quieras actualizar la app
```bash
npm run ios:sync
npm run ios:open
```

## En Xcode
1. Selecciona el proyecto **App** → target **App** → **Signing & Capabilities**.
2. Marca *Automatically manage signing* y elige tu Apple ID en **Team** (Xcode → Settings → Accounts, si no sale).
3. Si dice que el bundle id está en uso, cambia `com.ivancastro.forma` por otro único (por ejemplo `com.ivancastro.forma.dev`) solo en local; no lo commitees.
4. Arriba, elige tu iPhone como destino y pulsa ▶.
5. En el iPhone: Ajustes → General → VPN y gestión de dispositivos → tu Apple ID → **Confiar**.

## Probar Strava (necesita la release a `main` y las funciones desplegadas)
Perfil/Integraciones → Conectar con Strava → autoriza → debe volver a Forma con la conexión hecha. Si no vuelve solo, la página muestra «Abrir Forma».

## Problemas típicos
- Pantalla azul unos segundos al arrancar: es el arranque en frío; mide cuánto tarda en tu iPhone.
- «Untrusted Developer»: falta el paso 5.
- La app deja de abrir tras 7 días: reinstala desde Xcode.
