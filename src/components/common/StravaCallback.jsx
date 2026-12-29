import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase';
import { exchangeStravaCode } from '../../services/stravaToken';
import { STRAVA_APP_STATE, buildAppReturnUrl } from '../../services/stravaApp';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

const StravaCallback = () => {
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('Iniciando conexión...');
  const [appUrl, setAppUrl] = useState(null);
  const navigate = useNavigate();
  
  const hasFetched = useRef(false);

  useEffect(() => {
    const handleCallback = async () => {
      if (hasFetched.current) return;
      hasFetched.current = true;

      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const error = params.get('error');

      // La autorización empezó en la app de iOS: se le devuelve el resultado; el canje lo hace ella.
      if (params.get('state') === STRAVA_APP_STATE) {
        const url = buildAppReturnUrl(params);
        setMessage('Volviendo a la app...');
        setAppUrl(url); // enlace de respaldo: el navegador puede bloquear el salto automático
        window.location.replace(url);
        return;
      }

      if (error) {
        setStatus('error');
        setMessage('Acceso denegado por el usuario.');
        return;
      }

      if (!code) {
        setStatus('error');
        setMessage('No se recibió código de Strava.');
        return;
      }

      try {
        setMessage('Conectando con Strava...');

        // El canje y el guardado de los tokens los hace la Edge Function `strava-token`: ni el secreto
        // ni los tokens pasan por el navegador. Antes comprobamos que hay sesión de Forma.
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user?.id) {
          throw new Error('No hay sesión activa. Inicia sesión en la app primero.');
        }
        await exchangeStravaCode(code);

        setStatus('success');
        setMessage('¡Conectado! Redirigiendo al Laboratorio...');
        
        setTimeout(() => {
            window.location.href = '/'; 
        }, 2000);

      } catch (err) {
        console.error("Error Strava Auth:", err);
        setStatus('error');
        setMessage('Error de conexión. ' + (err.message === 'Bad Request' ? 'El código caducó. Intenta conectar de nuevo.' : err.message));
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-sunken-2 p-4 transition-colors duration-300">
      <div className="bg-surface p-8 rounded-lg shadow-sm text-center max-w-md w-full border border-line">
        
        {status === 'processing' && (
            <>
                <Loader2 className="animate-spin h-12 w-12 text-action-3 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-ink-2 uppercase tracking-tight">Procesando</h2>
            </>
        )}

        {status === 'success' && (
            <>
                <CheckCircle className="h-12 w-12 text-positive mx-auto mb-4" />
                <h2 className="text-xl font-bold text-ink-2 uppercase tracking-tight">¡Éxito!</h2>
            </>
        )}

        {status === 'error' && (
            <>
                <XCircle className="h-12 w-12 text-danger mx-auto mb-4" />
                <h2 className="text-xl font-bold text-ink-2 uppercase tracking-tight">Error</h2>
            </>
        )}

        <p className="text-[12px] font-bold text-ink-3 uppercase tracking-[0.08em] mt-3">{message}</p>

        {appUrl && (
            <a href={appUrl} className="mt-6 block w-full py-2.5 bg-surface-2 hover:bg-fill-7 text-body-2 rounded font-bold text-[12px]">
                Abrir Forma
            </a>
        )}
        
        {status === 'error' && (
            <button onClick={() => navigate('/')} className="mt-6 w-full py-2.5 bg-surface-2 hover:bg-fill-7 text-body-2 rounded font-bold text-[12px] uppercase tracking-[0.08em] transition-colors">
                Volver a intentar
            </button>
        )}
      </div>
    </div>
  );
};

export default StravaCallback;