// Llamadas a la API de Intervals.icu con la clave personal del atleta.

/**
 * Calls Intervals.icu API directly.
 */
export async function callIntervalsProxy({ endpoint, athleteId, apiKey, params = {} }) {
  const pathDetail = endpoint ? `/${endpoint}` : '';
  const queryUrl = new URL(`https://intervals.icu/api/v1/athlete/${athleteId}${pathDetail}`);
  Object.keys(params).forEach(key => queryUrl.searchParams.append(key, params[key]));

  const authString = 'Basic ' + window.btoa(`API_KEY:${apiKey}`);

  const res = await fetch(queryUrl.toString(), {
    method: 'GET',
    headers: {
      'Authorization': authString,
      'Accept': 'application/json'
    }
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Error ${res.status} Intervals.icu: ${text}`);
  }

  return res.json();
}
