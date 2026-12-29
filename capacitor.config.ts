import type { CapacitorConfig } from '@capacitor/cli';

// La web va empaquetada dentro de la app (webDir), no se carga desde Vercel.
const config: CapacitorConfig = {
  appId: 'com.ivancastro.forma',
  appName: 'Forma',
  webDir: 'dist',
  // Azul de la marca: el arranque en frío no deja un fogonazo blanco entre la pantalla de lanzamiento y la web.
  backgroundColor: '#2457ff',
};

export default config;
