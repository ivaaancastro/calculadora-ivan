/**
 * StravaConnect.jsx — Botón para iniciar el flujo OAuth2 con Strava.
 * Redirige al endpoint de autenticación de Strava con los scopes necesarios.
 */
import React from 'react';

import { Activity } from 'lucide-react';
import { isNativeApp } from '../../utils/platform';
import { STRAVA_APP_STATE } from '../../services/stravaApp';

const StravaConnect = () => {
  const handleConnect = () => {
    // 1. Cogemos las credenciales del entorno
    const clientId = import.meta.env.VITE_STRAVA_CLIENT_ID;
    const redirectUri = import.meta.env.VITE_STRAVA_REDIRECT_URI;
    
    // 2. Definimos qué permisos queremos (Scopes)
    // read: perfil básico
    // activity:read_all: leer todas las actividades (públicas y privadas)
    const scope = 'read,activity:read_all';
    
    // 3. Construimos la URL mágica de Strava
    // En la app de iOS, `state` hace que la web reenvíe el resultado al esquema forma://.
    const native = isNativeApp();
    const state = native ? `&state=${STRAVA_APP_STATE}` : '';
    const stravaUrl = `https://www.strava.com/oauth/authorize?client_id=${clientId}&response_type=code&redirect_uri=${redirectUri}&approval_prompt=force&scope=${scope}${state}`;

    // 4. Redirigimos al usuario fuera de nuestra app, hacia Strava (en iOS, en un navegador del sistema)
    if (native) {
      import('@capacitor/browser').then(({ Browser }) => Browser.open({ url: stravaUrl }));
      return;
    }
    window.location.href = stravaUrl;
  };

  return (
    <button
      onClick={handleConnect}
      aria-label="Conectar con Strava"
      className="bg-strava hover:bg-strava-hover text-white font-bold py-2 px-3 sm:px-4 rounded-xl flex items-center gap-2 transition shadow-sm text-sm whitespace-nowrap"
    >
      <Activity size={18} />
      {/* En la cabecera móvil el texto completo no cabe junto al perfil; la etiqueta
          accesible no cambia. */}
      <span className="hidden sm:inline">Conectar con Strava</span>
      <span className="sm:hidden">Conectar</span>
    </button>
  );
};

export default StravaConnect;