import { Capacitor } from '@capacitor/core';

/** true dentro de la app nativa de iOS (Capacitor); false en el navegador y la PWA. */
export const isNativeApp = () => Capacitor.isNativePlatform();
