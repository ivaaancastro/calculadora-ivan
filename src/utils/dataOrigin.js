// Atribución del origen de los datos de bienestar (fix/cierre-pendientes, D1 y D2).
// El wellness de intervals.icu no dice qué dispositivo generó cada dato: «Garmin» solo se nombra
// si la cuenta tiene activada la descarga de bienestar de Garmin. Sin logotipos ni modelo.

export const GARMIN_ORIGIN = 'Incluye datos de Garmin vía intervals.icu';
export const INTERVALS_ORIGIN = 'Datos vía intervals.icu';

/** Solo un `true` explícito cuenta; cualquier otro valor se trata como «no se sabe». */
export const hasGarminWellness = (athlete) => athlete?.icu_garmin_download_wellness === true;

/** Texto a mostrar junto a los datos, o `null` si no hay datos reales que atribuir. */
export const dataOriginText = ({ hasData, garmin }) => {
    if (!hasData) return null;
    return garmin ? GARMIN_ORIGIN : INTERVALS_ORIGIN;
};
