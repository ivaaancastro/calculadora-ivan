// Glosario único (spec-b6, RF-2): nombre, sigla, unidad y explicación de cada concepto. Si una
// pantalla nombra o explica una métrica, lo lee de aquí. Sin React.

export const UNITS = Object.freeze({ hr: 'lpm', cadenceRun: 'ppm', cadenceBike: 'rpm', vo2max: 'ml/kg/min', power: 'W' });

const entry = (name, description, extra = {}) => Object.freeze({ name, description, ...extra });

export const GLOSSARY = Object.freeze({
    load: entry('Carga', 'La carga (TSS) resume una sesión según su duración e intensidad: una hora al umbral son 100. Las sumas indican su periodo, como «Carga 7 d».'),
    ctl: entry('Fitness', 'Media de tu carga de las últimas 6 semanas: tu base.', { sigla: 'CTL' }),
    atl: entry('Fatiga', 'Media de tu carga de los últimos 7 días: el cansancio reciente.', { sigla: 'ATL' }),
    tsb: entry('Forma', 'Fitness menos Fatiga: lo fresco que llegas.', { sigla: 'TSB' }),
    acwr: entry('Ratio de carga', 'Carga media de los últimos 7 días frente a la de 28.'),
    ramp: entry('Rampa', 'Cambio del Fitness en 7 días.', { unit: 'puntos/semana' }),
    hrv: entry('VFC', 'Variación entre latidos en reposo.', { unit: 'ms' }),
    rhr: entry('FC en reposo', 'Latidos por minuto en reposo.', { unit: UNITS.hr }),
    recovery: entry('Recuperación', 'Puntuación del día, de 0 a 100.'),
    effort: entry('Esfuerzo del día', 'Cuánto te ha exigido el día según su carga, de 0 a 100.'),
    impact: entry('Beneficio de la sesión', 'Lo que entrena la sesión: su efecto aeróbico y anaeróbico.'),
    // Beneficio de la sesión (spec beneficio-coach, D2): las 7 etiquetas, la de fuerza y los avisos.
    benefitRecovery: entry('Recuperación', 'Esfuerzo muy suave: ayuda a recuperar y a llegar mejor a la siguiente sesión.'),
    benefitMaintenance: entry('Mantenimiento', 'Carga suficiente para conservar tu nivel actual, sin empujarlo.'),
    benefitBase: entry('Base aeróbica', 'Resistencia a ritmo cómodo: construye la base sobre la que se apoya el resto del entrenamiento.'),
    benefitTempo: entry('Tempo', 'Ritmo sostenido y exigente pero controlado: mejora la eficiencia al ir rápido durante mucho rato.'),
    benefitThreshold: entry('Umbral', 'Esfuerzo cerca de tu límite sostenible: sube el ritmo o la potencia que aguantas durante una hora.'),
    benefitVo2: entry('VO₂ máx', 'Esfuerzos muy intensos de varios minutos: elevan tu techo aeróbico, el oxígeno máximo que puedes usar.'),
    benefitAnaerobic: entry('Capacidad anaeróbica', 'Esfuerzos cortos y explosivos repetidos: mejora tu capacidad de repetir arrancadas y sprints.'),
    benefitStrength: entry('Fuerza', 'Sesión de fuerza: el pulso no mide su estímulo, así que no se valora el efecto aeróbico ni anaeróbico.'),
    benefitEstimated: entry('Estimado', 'Calculado a partir de la carga y la intensidad de la sesión, sin el detalle segundo a segundo.'),
    benefitHighLoad: entry('Carga muy alta', 'Esta sesión te ha exigido bastante más de lo habitual: conviene descansar o ir muy suave.'),
    benefitNoData: entry('Sin datos suficientes', 'Con menos de 10 minutos, o sin pulso, potencia ni ritmo, no se puede valorar el beneficio.'),
    benefitNoAnaerobic: entry('Sin potencia ni ritmo', 'Sin potencia ni ritmo no se puede medir el efecto anaeróbico.'),
    effectLight: entry('Leve', 'Efecto pequeño sobre tu forma.'),
    effectMaintains: entry('Mantiene', 'Efecto suficiente para conservar tu nivel.'),
    effectImproves: entry('Mejora', 'Efecto que mejora tu forma.'),
    effectImprovesMuch: entry('Mejora mucho', 'Efecto grande sobre tu forma.'),
    vo2max: entry('VO₂max', 'Oxígeno máximo que puedes consumir por kilo y minuto.', { unit: UNITS.vo2max }),
    ftp: entry('FTP', 'Potencia que puedes sostener alrededor de una hora.', { unit: UNITS.power }),
    ftpEstimated: entry('FTP estimado', 'FTP calculado a partir de tus mejores esfuerzos.', { unit: UNITS.power }),

    // Tarjetas de Rendimiento.
    thresholds: entry('Umbrales actuales', 'Tus valores de referencia, configurados en tu perfil.'),
    loadBalance: entry('Distribución de carga', 'Reparte la carga de cada sesión según el tiempo en cada zona. Cuentan carrera, bici, natación y otros deportes; no fuerza, yoga ni caminata.'),
    powerProfile: entry('Perfil de potencia', 'Tu potencia máxima comparada con categorías típicas (Coggan).'),
    racePrediction: entry('Pronóstico de carrera', 'Predicción teórica basada en tu VO₂max de carrera (estimado de ritmo y FC).'),
    weeklyVolume: entry('Volumen semanal', 'Horas y carga de entrenamiento de cada semana. Las barras (eje izquierdo) son las horas y la línea (eje derecho), la carga.'),

    // Cifras del detalle de actividad.
    kcal: entry('Calorías', 'Las kilocalorías son una estimación de la energía que has gastado en la actividad. Es un dato aproximado: en bici procede del trabajo mecánico (kJ), que equivale casi 1:1 a kcal.'),
    if: entry('IF', 'El Factor de Intensidad (IF) relaciona la intensidad media de la actividad con tu intensidad máxima sostenible (umbral). Un IF de 1,00 equivale a esforzarte al límite durante una hora. Valores más altos indican una sesión más exigente.'),
    np: entry('NP', 'La Potencia Normalizada (NP) es una potencia media ajustada que tiene en cuenta los cambios de ritmo y los esfuerzos puntuales. Refleja mejor el esfuerzo fisiológico real que la potencia media simple, sobre todo en sesiones con subidas, sprints o cambios de ritmo.'),
    vi: entry('VI', 'El Índice de Variabilidad (VI) divide la potencia normalizada entre la potencia media. Cerca de 1,00 el esfuerzo fue constante; por encima de 1,10, con muchos cambios de ritmo.'),
    work: entry('Trabajo', 'El Trabajo (kJ) es la energía mecánica total que has generado durante la actividad, expresada en kilojulios. En ciclismo equivale aproximadamente a las calorías quemadas al pedalear y es una buena referencia del volumen de trabajo realizado.'),
    hrAvg: entry('FC media', 'Promedio de latidos por minuto durante la actividad. Te ayuda a calibrar la intensidad real del esfuerzo y a comparar sesiones similares en el tiempo.'),
    pace: entry('Ritmo medio', 'Tiempo medio que tardas en recorrer un kilómetro (min/km). Un número menor significa que has ido más rápido. Se usa sobre todo en carrera y marcha.'),
    speed: entry('Velocidad media', 'Velocidad media de la actividad en kilómetros por hora (km/h), incluidas paradas y cambios de ritmo.'),
    distance: entry('Distancia', 'La Distancia es el recorrido total cubierto durante la actividad, en kilómetros. Es la métrica más básica de volumen de entrenamiento.'),
    duration: entry('Tiempo', 'El Tiempo es la duración total de la actividad, en horas, minutos y segundos. Incluye todo el tiempo transcurrido desde el inicio hasta el fin del registro.'),
    elevation: entry('Desnivel', 'El Desnivel positivo es el total de metros de ascenso acumulado durante la actividad. Cuanto mayor sea, más exigente ha sido la sesión desde el punto de vista muscular y cardiaco.'),
    cadence: entry('Cadencia', 'Pasos o pedaladas por minuto (ppm en carrera, rpm en bici). Te ayuda a encontrar un ritmo eficiente y cómodo.'),
    wattsAvg: entry('Potencia media', 'Promedio de vatios generados durante la actividad. Es la medida principal de intensidad en ciclismo con potenciómetro y permite comparar sesiones de forma objetiva.'),
    ef: entry('Eficiencia', 'El Factor de Eficiencia (EF) relaciona la potencia o la velocidad con tu frecuencia cardiaca. Cuanto más alto, más produces con menos pulso.'),
    decoupling: entry('Desacople', 'El desacople aeróbico mide cuánto cambia tu eficiencia entre la primera y la segunda mitad de la actividad. Un valor bajo indica un pulso estable para el mismo esfuerzo: buena base aeróbica.'),
});

/** Nombre con sigla para presentar una cifra («Fitness (CTL)»). En leyendas y huecos pequeños, `.name`. */
export const titled = (id) => {
    const { name, sigla } = GLOSSARY[id];
    return sigla ? `${name} (${sigla})` : name;
};
