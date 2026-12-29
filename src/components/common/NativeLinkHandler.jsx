import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { isNativeApp } from '../../utils/platform';
import { parseStravaReturn } from '../../services/stravaApp';
import { exchangeStravaCode } from '../../services/stravaToken';

/**
 * Solo en la app de iOS: recibe `forma://strava-callback?...` (vuelta de Strava), cierra el
 * navegador del sistema y canjea el código con la Edge Function `strava-token`, como en la web.
 */
export default function NativeLinkHandler() {
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    let handle;
    let cancelled = false;

    (async () => {
      const [{ App }, { Browser }] = await Promise.all([import('@capacitor/app'), import('@capacitor/browser')]);
      const listener = await App.addListener('appUrlOpen', async ({ url }) => {
        const result = parseStravaReturn(url);
        if (!result) return;
        await Browser.close().catch(() => {});
        if (result.error) {
          toast.error('Strava no autorizó la conexión.');
          return;
        }
        try {
          await exchangeStravaCode(result.code);
          toast.success('¡Strava conectado!');
          setTimeout(() => window.location.assign('/'), 1200);
        } catch (err) {
          toast.error(`Error de conexión con Strava. ${err.message}`);
        }
      });
      if (cancelled) listener.remove();
      else handle = listener;
    })();

    return () => {
      cancelled = true;
      handle?.remove();
    };
  }, []);

  return null;
}
