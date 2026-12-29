import type { CapacitorConfig } from '@capacitor/cli';

// La web va empaquetada dentro de la app (webDir), no se carga desde Vercel.
const config: CapacitorConfig = {
  appId: 'com.ivancastro.forma',
  appName: 'Forma',
  webDir: 'dist',
};

export default config;
