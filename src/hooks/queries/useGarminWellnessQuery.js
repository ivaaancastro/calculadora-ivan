// ¿La cuenta de intervals.icu descarga el bienestar de Garmin? Solo se guarda el sí/no, no el atleta.
import { useQuery } from '@tanstack/react-query';
import { callIntervalsProxy } from '../../services/intervalsApi';
import { hasGarminWellness } from '../../utils/dataOrigin';

export const useGarminWellnessQuery = (settings) => {
    const { intervalsId: athleteId, intervalsKey: apiKey } = settings ?? {};
    return useQuery({
        queryKey: ['garmin-wellness', athleteId],
        enabled: !!(athleteId && apiKey),
        staleTime: 1000 * 60 * 60 * 24,
        retry: false,
        queryFn: async () => hasGarminWellness(await callIntervalsProxy({ endpoint: '', athleteId, apiKey })),
    });
};
