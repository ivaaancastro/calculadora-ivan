/**
 * trainingBenefit.ts — Beneficio principal de una sesión (spec beneficio-coach, §7). Sin React.
 *
 * - Efecto aeróbico (0–5): la carga (TSS de `calculateActivityTSS`) escalada por la forma del
 *   usuario (CTL). Crece con la duración y baja si el usuario está más en forma.
 * - Efecto anaeróbico (0–5): solo con potencia (bici) o ritmo (carrera). Sin ellos es `null`.
 * - Etiqueta: sale del tiempo en zonas (tabla de decisión §7.3), no de un IF medio.
 * - Sin streams: modo estimado desde TSS e IF.
 */
import { GLOSSARY } from './glossary';
import { sportOf } from './sport';
import { calculateActivityTSS } from './tssEngine';
import type { Activity, UserSettings } from './tssEngine';
import { pauseThreshold } from './streamTime';
import { secondsInZones as secondsInZonesJs, paceToSec } from './zones';

type SecondsInZones = (
  values: number[], time: number[], mins: number[], opts?: { ignore?: (v: number) => boolean; maxGap?: number },
) => number[];
const secondsInZones = secondsInZonesJs as SecondsInZones;

// ── Constantes (valores iniciales, calibrables) ──────────────────────────────
/** TSS con el que el efecto aeróbico llega al 63 % de la escala para un usuario de referencia. */
export const L0 = 88;
/** CTL del usuario de referencia. */
export const FORM_REF_CTL = 40;
export const FORM_FACTOR_MIN = 0.6;
export const FORM_FACTOR_MAX = 2.0;
/** Duración mínima para valorar una sesión (minutos). */
export const MIN_SESSION_MIN = 10;

/** Mínimos de cada banda de intensidad (Z1, Z2, Z3, umbral, VO₂) como fracción del umbral. */
export const HR_BAND_MINS = [0, 0.81, 0.90, 0.94, 1.03];
export const POWER_BAND_MINS = [0, 0.56, 0.76, 0.91, 1.06];
export const PACE_BAND_MINS = [0, 0.785, 0.887, 0.953, 1.044];

export const HR_MIN_VALID = 30;
export const HR_MAX_VALID = 230;
/** Salto de FC (lpm por segundo) a partir del cual la muestra se considera ruido. */
export const HR_MAX_JUMP = 40;

export const VO2_MIN_MIN = 6;
export const VO2_MIN_SHARE = 0.15;
export const THRESHOLD_MIN_MIN = 10;
export const THRESHOLD_MIN_SHARE = 0.40;
export const TEMPO_MIN_MIN = 20;
export const TEMPO_MIN_SHARE = 0.30;

export const BASE_MIN_AEROBIC = 1.5;
export const MAINTENANCE_MIN_AEROBIC = 1.0;

/** Esfuerzo anaeróbico: duración (s), potencia mínima (× FTP) y velocidad mínima (× umbral). */
export const EFFORT_MIN_SEC = 10;
export const EFFORT_MAX_SEC = 180;
export const EFFORT_POWER_RATIO = 1.2;
export const EFFORT_SPEED_RATIO = 1.1;
export const EFFORT_SMOOTH_POWER_SEC = 5;
export const EFFORT_SMOOTH_SPEED_SEC = 10;
export const ANAEROBIC_LABEL_MIN = 2.5;
export const ANAEROBIC_LABEL_MIN_EFFORTS = 4;
/** `anaeróbico = 5·(1 − e^(−puntos / ANAEROBIC_SCALE))`: 4 esfuerzos medios ≈ 2,5. */
export const ANAEROBIC_SCALE = 4.5;

export const HIGH_LOAD_RATIO = 2;
export const HIGH_LOAD_AEROBIC = 4.8;

/** IF de corte del modo estimado. */
export const ESTIMATE_IF_CUTS = { recovery: 0.55, base: 0.75, tempo: 0.90, threshold: 1.05 };

// ── Tipos ────────────────────────────────────────────────────────────────────
export type BenefitId =
  | 'recovery' | 'maintenance' | 'base' | 'tempo' | 'threshold' | 'vo2' | 'anaerobic' | 'strength';

export interface BenefitContext {
  /** Fitness (CTL) de la víspera. Sin él, la forma cuenta como la de referencia. */
  ctl?: number | null;
  /** TSS típico del usuario en este deporte (mediana de las últimas semanas). */
  typicalTss?: number | null;
}

export interface TrainingBenefit {
  /** `null` si no hay datos suficientes. */
  id: BenefitId | null;
  label: string | null;
  description: string;
  aerobic: number | null;
  anaerobic: number | null;
  aerobicBand: string | null;
  anaerobicBand: string | null;
  /** Calculado sin streams. */
  estimated: boolean;
  loadWarning: boolean;
  /** Carga de la sesión (TSS) usada como dosis. */
  tss: number;
  /** Minutos en cada banda (Z1, Z2, Z3, umbral, VO₂); `null` sin streams. */
  minutes: number[] | null;
  /** Esfuerzos anaeróbicos detectados. */
  efforts: number;
}

const LABEL_KEY: Record<BenefitId, keyof typeof GLOSSARY> = {
  recovery: 'benefitRecovery',
  maintenance: 'benefitMaintenance',
  base: 'benefitBase',
  tempo: 'benefitTempo',
  threshold: 'benefitThreshold',
  vo2: 'benefitVo2',
  anaerobic: 'benefitAnaerobic',
  strength: 'benefitStrength',
};

export const benefitLabel = (id: BenefitId): string => GLOSSARY[LABEL_KEY[id]].name;
export const benefitDescription = (id: BenefitId): string => GLOSSARY[LABEL_KEY[id]].description;
export const BENEFIT_IDS = Object.keys(LABEL_KEY) as BenefitId[];

type Streams = NonNullable<Activity['streams_data']> & {
  velocity_smooth?: { data: number[] };
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round1 = (v: number) => Number(v.toFixed(1));

// ── Efectos ──────────────────────────────────────────────────────────────────
/** Factor de forma: un usuario con más Fitness necesita más carga para el mismo efecto. */
export const formFactor = (ctl?: number | null): number =>
  ctl != null && ctl > 0 ? clamp(ctl / FORM_REF_CTL, FORM_FACTOR_MIN, FORM_FACTOR_MAX) : 1;

/** Efecto aeróbico 0–5 desde la carga y el Fitness. */
export const aerobicEffect = (tss: number, ctl?: number | null): number =>
  tss > 0 ? 5 * (1 - Math.exp(-tss / (L0 * formFactor(ctl)))) : 0;

/** Banda con nombre de un efecto (D1). */
export const effectBand = (value: number | null): string | null => {
  if (value == null) return null;
  if (value < 1) return GLOSSARY.effectLight.name;
  if (value < 1.5) return GLOSSARY.effectMaintains.name;
  if (value < 3.5) return GLOSSARY.effectImproves.name;
  return GLOSSARY.effectImprovesMuch.name;
};

/** Serie a 1 Hz (NaN en pausas y huecos): cada muestra cubre el intervalo que termina en ella. */
const perSecond = (values: number[], time: number[]): number[] => {
  const n = Math.min(values.length, time.length);
  if (!n) return [];
  const limit = pauseThreshold(time);
  const out: number[] = [values[0]];
  for (let i = 1; i < n; i++) {
    const dt = Math.round(time[i] - time[i - 1]);
    if (!(dt > 0)) continue;
    if (dt > limit) {
      for (let s = 0; s < dt - 1; s++) out.push(NaN);
      out.push(values[i]);
    } else {
      for (let s = 0; s < dt; s++) out.push(values[i]);
    }
  }
  return out;
};

/** Media móvil de `w` segundos; NaN si la ventana contiene un hueco. */
const rolling = (series: number[], w: number): number[] => {
  const out = new Array(series.length).fill(NaN);
  let sum = 0;
  let bad = 0;
  for (let i = 0; i < series.length; i++) {
    const v = series[i];
    if (Number.isFinite(v)) sum += v; else bad++;
    if (i >= w) {
      const old = series[i - w];
      if (Number.isFinite(old)) sum -= old; else bad--;
    }
    if (i >= w - 1 && bad === 0) out[i] = sum / w;
  }
  return out;
};

interface EffortsResult { count: number; points: number }

/** Esfuerzos de 10 s a 3 min por encima de `threshold` (serie suavizada a 1 Hz). */
export const detectEfforts = (smoothed: number[], threshold: number): EffortsResult => {
  let count = 0;
  let points = 0;
  let start = -1;
  let sum = 0;
  const close = (end: number) => {
    const len = end - start;
    if (start >= 0 && len >= EFFORT_MIN_SEC && len <= EFFORT_MAX_SEC) {
      const ratio = sum / len / threshold;
      count++;
      points += 0.6 + Math.min(0.4, Math.max(0, (ratio - 1) * 2));
    }
    start = -1;
    sum = 0;
  };
  for (let i = 0; i < smoothed.length; i++) {
    const v = smoothed[i];
    if (Number.isFinite(v) && v >= threshold) {
      if (start < 0) start = i;
      sum += v;
    } else if (start >= 0) close(i);
  }
  if (start >= 0) close(smoothed.length);
  return { count, points };
};

const anaerobicFromPoints = (points: number) => 5 * (1 - Math.exp(-points / ANAEROBIC_SCALE));

// ── Tiempo por banda ─────────────────────────────────────────────────────────
interface Bands { minutes: number[]; totalSec: number }

const cleanHr = (hr: number[], time: number[]): number[] =>
  hr.map((v, i) => {
    if (!(v >= HR_MIN_VALID && v <= HR_MAX_VALID)) return 0;
    if (i > 0) {
      const dt = time[i] - time[i - 1];
      if (dt > 0 && Math.abs(v - hr[i - 1]) / dt > HR_MAX_JUMP) return 0;
    }
    return v;
  });

/**
 * Tiempo por banda. `zeroIsData`: con potencia, 0 W (sin pedalear) es dato y cuenta como Z1, para que
 * los porcentajes sean sobre la sesión y no sobre el tiempo pedaleando. En FC y ritmo, 0 es «sin dato».
 */
const bandsFrom = (values: number[], time: number[], mins: number[], scale: number, zeroIsData = false): Bands => {
  const sec = secondsInZones(values, time, mins.map((m) => m * scale), {
    ignore: zeroIsData ? (v: number) => !(v >= 0) : (v: number) => !(v > 0),
    maxGap: pauseThreshold(time),
  });
  return { minutes: sec.map((s) => s / 60), totalSec: sec.reduce((a, b) => a + b, 0) };
};

/** Velocidad umbral (m/s) desde el ritmo del perfil; `null` si el ritmo no es válido. Sin ritmo, 4:30. */
export const paceThresholdSpeed = (settings: UserSettings): number | null => {
  const raw = settings.run?.thresholdPace;
  if (raw != null && raw !== '' && !/^\d{1,2}:[0-5]\d$/.test(String(raw).trim())) return null;
  const sec = paceToSec(raw ? String(raw).trim() : '4:30');
  return sec > 0 ? 1000 / sec : null;
};

// ── Modelo ───────────────────────────────────────────────────────────────────
const decide = (
  aerobic: number, anaerobic: number | null, efforts: number, bands: Bands,
): BenefitId => {
  const [, , z3, thr, vo2] = bands.minutes;
  const total = bands.totalSec / 60;
  const share = (m: number) => (total > 0 ? m / total : 0);
  if (anaerobic != null && anaerobic >= ANAEROBIC_LABEL_MIN && efforts >= ANAEROBIC_LABEL_MIN_EFFORTS) return 'anaerobic';
  if (vo2 >= VO2_MIN_MIN && share(vo2) >= VO2_MIN_SHARE) return 'vo2';
  if (thr + vo2 >= THRESHOLD_MIN_MIN && share(thr + vo2) >= THRESHOLD_MIN_SHARE) return 'threshold';
  if (z3 + thr + vo2 >= TEMPO_MIN_MIN && share(z3 + thr + vo2) >= TEMPO_MIN_SHARE) return 'tempo';
  if (aerobic >= BASE_MIN_AEROBIC) return 'base';
  if (aerobic >= MAINTENANCE_MIN_AEROBIC) return 'maintenance';
  return 'recovery';
};

const estimateFromIf = (aerobic: number, intensityFactor: number): BenefitId => {
  if (aerobic < MAINTENANCE_MIN_AEROBIC || intensityFactor < ESTIMATE_IF_CUTS.recovery) return 'recovery';
  if (intensityFactor < ESTIMATE_IF_CUTS.base) return 'base';
  if (intensityFactor < ESTIMATE_IF_CUTS.tempo) return 'tempo';
  if (intensityFactor < ESTIMATE_IF_CUTS.threshold) return 'threshold';
  return 'vo2';
};

const empty = (overrides: Partial<TrainingBenefit> = {}): TrainingBenefit => ({
  id: null,
  label: null,
  description: GLOSSARY.benefitNoData.description,
  aerobic: null,
  anaerobic: null,
  aerobicBand: null,
  anaerobicBand: null,
  estimated: false,
  loadWarning: false,
  tss: 0,
  minutes: null,
  efforts: 0,
  ...overrides,
});

const isStrength = (type: string) => sportOf(type) === 'strength' && !/^workout$/i.test(String(type).trim());

/**
 * Beneficio de una sesión. `act.streams_data` son los streams completos (nunca parciales de arranque).
 * `act.duration` está en minutos.
 */
export function trainingBenefit(
  act: Activity | null | undefined,
  settings: UserSettings,
  context: BenefitContext = {},
): TrainingBenefit | null {
  if (!act) return null;
  const durMin = Number(act.duration) || 0;

  if (isStrength(act.type)) {
    return empty({ id: 'strength', label: benefitLabel('strength'), description: benefitDescription('strength') });
  }

  const streams = (act.streams_data ?? {}) as Streams;
  const time = streams.time?.data;
  const sport = sportOf(act.type);
  const isBike = sport === 'bike';
  const isRun = sport === 'run';

  const watts = isBike ? streams.watts?.data : undefined;
  const hrRaw = streams.heartrate?.data;
  const speed = isRun ? streams.velocity_smooth?.data : undefined;

  const profile = isBike ? settings.bike : settings.run;
  const lthr = Number(profile?.lthr) || (isBike ? 165 : 170);
  const ftp = Number(settings.bike?.ftp) || 200;

  // Canal de intensidad: potencia (bici) → FC → ritmo (carrera).
  let bands: Bands | null = null;
  if (time?.length) {
    // Un medidor roto (todo 0 W) no sirve: se usa la FC.
    const hasPower = !!watts?.some((w) => w > 0) && ftp > 0;
    const thrSpeed = paceThresholdSpeed(settings);
    const hr = hrRaw?.length ? cleanHr(hrRaw, time) : null;
    if (hasPower) bands = bandsFrom(watts as number[], time, POWER_BAND_MINS, ftp, true);
    else if (hr) bands = bandsFrom(hr, time, HR_BAND_MINS, lthr);
    else if (speed?.length && thrSpeed) bands = bandsFrom(speed, time, PACE_BAND_MINS, thrSpeed);
    if (bands && bands.totalSec / 60 < 1) bands = null;
  }

  const tssResult = calculateActivityTSS(act, settings);
  const providedTss = Number(act.tss) > 0 ? Number(act.tss) : 0;
  const tss = bands ? tssResult.tss : providedTss || tssResult.tss;
  const hasPhysiology = !!bands || Number(act.hr_avg) > 0 || providedTss > 0 || Number(act.watts_avg) > 0;

  if (durMin < MIN_SESSION_MIN || !hasPhysiology || !(tss > 0)) return empty({ tss });

  const extra = act as Activity & { intensity_factor?: number | string };
  const aerobic = round1(aerobicEffect(tss, context.ctl));
  const loadWarning = aerobic >= HIGH_LOAD_AEROBIC
    || (Number(context.typicalTss) > 0 && tss > HIGH_LOAD_RATIO * Number(context.typicalTss));

  // Sin streams: estimado desde TSS e IF.
  if (!bands) {
    const ifValue = Number(extra.intensity_factor) > 0 ? Number(extra.intensity_factor) : Number(tssResult.intensity_factor) || 0;
    const id = estimateFromIf(aerobic, ifValue);
    return empty({
      id, label: benefitLabel(id), description: benefitDescription(id),
      aerobic, aerobicBand: effectBand(aerobic), estimated: true, loadWarning, tss,
    });
  }

  // Efecto anaeróbico: solo con potencia (bici) o ritmo (carrera).
  let anaerobic: number | null = null;
  let efforts = 0;
  if (time) {
    let result: EffortsResult | null = null;
    if (watts?.some((w) => w > 0) && ftp > 0) {
      result = detectEfforts(rolling(perSecond(watts, time), EFFORT_SMOOTH_POWER_SEC), ftp * EFFORT_POWER_RATIO);
    } else if (speed?.length && paceThresholdSpeed(settings)) {
      result = detectEfforts(rolling(perSecond(speed, time), EFFORT_SMOOTH_SPEED_SEC), (paceThresholdSpeed(settings) as number) * EFFORT_SPEED_RATIO);
    }
    if (result) {
      anaerobic = round1(anaerobicFromPoints(result.points));
      efforts = result.count;
    }
  }

  const id = decide(aerobic, anaerobic, efforts, bands);
  return empty({
    id, label: benefitLabel(id), description: benefitDescription(id),
    aerobic, anaerobic, aerobicBand: effectBand(aerobic), anaerobicBand: effectBand(anaerobic),
    loadWarning, tss, minutes: bands.minutes.map(round1), efforts,
  });
}
