/**
 * Streams recortados del arranque (B8a · P4): solo time/heartrate/watts/velocity_smooth.
 * Se marcan por identidad (WeakSet) para no añadir claves a los datos. El detalle los trata como
 * «no cargados» y pide el stream completo.
 */
const partial = new WeakSet<object>();

export const markPartialStreams = <T extends object>(s: T): T => { partial.add(s); return s; };
export const isPartialStreams = (s: unknown): boolean => !!s && typeof s === 'object' && partial.has(s as object);
