// Sesiones sintéticas a 1 Hz para las pruebas del beneficio (spec beneficio-coach §7.5).
// Perfil: LTHR 170, FC máx. 195, reposo 50, FTP 250, ritmo umbral 4:30.
export const settings = {
    gender: 'male',
    weight: 70,
    fcReposo: 50,
    run: { max: 195, lthr: 170, thresholdPace: '4:30' },
    bike: { max: 195, lthr: 170, ftp: 250 },
};

/** Velocidad umbral de carrera (m/s). */
export const thresholdSpeed = 1000 / (4 * 60 + 30);

/**
 * Une tramos `{ sec, hr, watts, speed }` en streams a 1 Hz. `{ pause: s }` deja un hueco en el
 * tiempo (la grabación se detiene). Devuelve `{ streams, minutes }`.
 */
export const build = (segments) => {
    const time = [];
    const heartrate = [];
    const watts = [];
    const velocity = [];
    let t = 0;
    let hasW = false;
    let hasV = false;
    let hasH = false;
    for (const seg of segments) {
        if (seg.pause) { t += seg.pause; continue; }
        for (let s = 0; s < seg.sec; s++) {
            time.push(t++);
            heartrate.push(seg.hr ?? 0);
            watts.push(seg.watts ?? 0);
            velocity.push(seg.speed ?? 0);
        }
        hasH ||= seg.hr != null;
        hasW ||= seg.watts != null;
        hasV ||= seg.speed != null;
    }
    const streams = { time: { data: time } };
    if (hasH) streams.heartrate = { data: heartrate };
    if (hasW) streams.watts = { data: watts };
    if (hasV) streams.velocity_smooth = { data: velocity };
    return { streams, minutes: time.length / 60 };
};

export const activity = (type, segments, extra = {}) => {
    const { streams, minutes } = build(segments);
    return { type, date: '2026-12-01', duration: Math.round(minutes), streams_data: streams, ...extra };
};

export const min = (m) => m * 60;
