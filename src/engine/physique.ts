import type { BodyTypeId, MuscleId, PhysiqueRatios } from '@/domain/types';
import { BODY_TYPES, MEASURE_INFO, PHOTO_STANDARDS, type PhotoMeasure } from '@/data/bodyTypes';
import { tierOf, tierScore } from './standards';
import { fmtNumber } from '@/utils/format';

/**
 * Análisis del físico a partir de las proporciones medidas en una foto (cálculo puro, sin IA
 * generativa): clasifica el tipo de cuerpo y sitúa cada zona en la escala de niveles usando
 * las tablas de referencia guardadas en la app (data/bodyTypes.ts).
 */

export const classifyBody = (sex: 'male' | 'female', r: Pick<PhysiqueRatios, 'shoulders' | 'waist' | 'hips'>): BodyTypeId => {
  const sh = r.shoulders / r.hips;
  // Sin cintura medible se clasifica solo por hombros y cadera
  if (!(r.waist > 0)) {
    if (sex === 'male') return sh >= 1.32 ? 'inverted_triangle' : sh < 1.12 ? 'triangle' : 'rectangle';
    return sh > 1.12 ? 'inverted_triangle' : sh < 0.95 ? 'triangle' : 'rectangle';
  }
  const sw = r.shoulders / r.waist;
  const wh = r.waist / r.hips;
  if (sex === 'male') {
    if (r.waist > 0.2 || wh > 0.95) return 'oval';
    if (sw >= 1.55 && r.waist <= 0.172) return 'v_shape';
    if (sh >= 1.32) return 'inverted_triangle';
    if (sh < 1.12) return 'triangle';
    return 'rectangle';
  }
  if (r.waist > 0.19 || wh > 0.88) return 'oval';
  if (sh > 1.12) return 'inverted_triangle';
  if (sh < 0.95) return 'triangle';
  if (wh <= 0.76) return 'hourglass';
  return 'rectangle';
};

export interface PhotoMeasureResult {
  key: PhotoMeasure;
  name: string;
  value: number;
  score: number;
  label: string;
  reliable: boolean;
  display: string;
}

export interface PhysiqueResult {
  bodyType: BodyTypeId;
  measures: PhotoMeasureResult[];
  scores: Partial<Record<MuscleId, number>>;
  symmetry: { label: string; diffPct: number }[];
  improvements: string[];
  priorities: MuscleId[];
}

export const analyzePhysique = (
  sex: 'male' | 'female',
  r: PhysiqueRatios,
  reliable: Partial<Record<keyof PhysiqueRatios, boolean>> = {},
  heightCm?: number,
): PhysiqueResult => {
  const std = PHOTO_STANDARDS[sex];
  const bodyType = classifyBody(sex, { shoulders: r.shoulders, hips: r.hips, waist: reliable.waist === false ? 0 : r.waist });
  const info = BODY_TYPES[sex][bodyType];
  const ok = (k: keyof PhysiqueRatios) => reliable[k] !== false && r[k] > 0;
  const cm = (v: number) => (heightCm ? ` ≈ ${fmtNumber(v * heightCm)} cm` : '');

  const values: Record<PhotoMeasure, { v: number; ok: boolean; display: string }> = {
    shoulders: { v: r.shoulders, ok: ok('shoulders'), display: `${fmtNumber(r.shoulders * 100, 1)} % de tu altura${cm(r.shoulders)}` },
    vtaper: { v: r.shoulders / r.waist, ok: ok('shoulders') && ok('waist'), display: `${fmtNumber(r.shoulders / r.waist, 2)} (ideal ≈ ${sex === 'male' ? '1,6' : '1,4'})` },
    arm: { v: r.arm, ok: ok('arm'), display: `${fmtNumber(r.arm * 100, 1)} % de tu altura${cm(r.arm)} de ancho` },
    forearm: { v: r.forearm, ok: ok('forearm'), display: `${fmtNumber(r.forearm * 100, 1)} % de tu altura${cm(r.forearm)}` },
    thigh: { v: r.thigh, ok: ok('thigh'), display: `${fmtNumber(r.thigh * 100, 1)} % de tu altura${cm(r.thigh)}` },
    calf: { v: r.calf, ok: ok('calf'), display: `${fmtNumber(r.calf * 100, 1)} % de tu altura${cm(r.calf)}` },
    lean: { v: 1 / r.waist, ok: ok('waist'), display: `cintura ${fmtNumber(r.waist * 100, 1)} % de tu altura${cm(r.waist)}` },
  };

  const raw = {} as Record<PhotoMeasure, number>;
  for (const k of Object.keys(values) as PhotoMeasure[]) raw[k] = values[k].ok ? tierScore(values[k].v, std[k]) : 0;
  // Ajuste previo por tipo de cuerpo: el grosor de brazos y piernas no puede indicar más músculo
  // del que permite la definición de la cintura (podría ser grasa).
  // Sin cintura medible no se puede valorar la definición: tope conservador en Intermedio
  const cap = values.lean.ok ? raw.lean + info.limbCap : 2.99;
  const limb = (s: number) => Math.min(s, cap);
  const sc: Record<PhotoMeasure, number> = {
    shoulders: limb(raw.shoulders),
    vtaper: raw.vtaper,
    arm: limb(raw.arm),
    forearm: limb(raw.forearm),
    thigh: limb(raw.thigh),
    calf: limb(raw.calf),
    lean: raw.lean,
  };

  const scores: Partial<Record<MuscleId, number>> = {};
  const put = (m: MuscleId, s: number) => s > 0 && (scores[m] = Math.round(s * 100) / 100);
  const delts = sc.shoulders && sc.vtaper ? (sc.shoulders + sc.vtaper) / 2 : sc.shoulders || sc.vtaper;
  put('delts_front', delts);
  put('delts_side', delts);
  put('delts_rear', delts - 0.3);
  put('traps', sc.shoulders - 0.5);
  put('lats', sc.vtaper);
  put('biceps', sc.arm);
  put('triceps', sc.arm);
  put('forearms', sc.forearm);
  put('quads', sc.thigh);
  put('adductors', sc.thigh - 0.3);
  put('hamstrings', sc.thigh - 0.5);
  put('calves', sc.calf);
  put('abs', sc.lean);
  put('obliques', sc.lean - 0.2);

  const measures: PhotoMeasureResult[] = (Object.keys(values) as PhotoMeasure[]).map((k) => ({
    key: k,
    name: MEASURE_INFO[k].name,
    value: values[k].v,
    score: sc[k],
    label: values[k].ok ? tierOf(sc[k]).label : 'No medible',
    reliable: values[k].ok,
    display: values[k].display,
  }));

  const symmetry: { label: string; diffPct: number }[] = [];
  const pair = (a: number, b: number, label: string) => {
    if (!(a > 0 && b > 0)) return;
    const d = Math.round((Math.abs(a - b) / Math.max(a, b)) * 100);
    symmetry.push({ label: d < 5 ? `${label}: simétricos` : `${label}: el ${a < b ? 'izquierdo' : 'derecho'} es un ${d} % más estrecho`, diffPct: d });
  };
  pair(r.armL, r.armR, 'Brazos');
  pair(r.thighL, r.thighR, 'Muslos');
  pair(r.calfL, r.calfR, 'Gemelos');
  if (Math.abs(r.shoulderTilt) >= 3) symmetry.push({ label: `Hombros: uno está ${fmtNumber(Math.abs(r.shoulderTilt), 0)}° más alto (puede ser la postura)`, diffPct: Math.round(Math.abs(r.shoulderTilt)) });
  if (Math.abs(r.hipTilt) >= 3) symmetry.push({ label: `Cadera inclinada ${fmtNumber(Math.abs(r.hipTilt), 0)}° (apoya el peso en las dos piernas)`, diffPct: Math.round(Math.abs(r.hipTilt)) });

  // Qué mejorar: zonas medibles más flojas + prioridades del tipo de cuerpo + asimetrías
  const improvements: string[] = [];
  const weakest = measures.filter((m) => m.reliable && m.key !== 'lean').sort((a, b) => a.score - b.score).slice(0, 2);
  for (const w of weakest) improvements.push(`${w.name}: es tu zona más floja en la foto (${w.label}). ${MEASURE_INFO[w.key].hint}`);
  if (values.lean.ok && sc.lean < 2.5) improvements.push('Cintura: reducir grasa abdominal mejorará tus proporciones y hará visible el músculo.');
  for (const s of symmetry.filter((x) => x.diffPct >= 6 && /^(Brazos|Muslos|Gemelos)/.test(x.label) && !x.label.includes('simétricos'))) improvements.push(`${s.label}. Incluye trabajo a una mano o a una pierna.`);
  improvements.push(...info.tips);

  return { bodyType, measures, scores, symmetry, improvements, priorities: info.priorities };
};
