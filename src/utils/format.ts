export const fmtDuration = (sec: number): string => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${m}:${String(r).padStart(2, '0')}`;
};

export const fmtMinutes = (min: number): string => {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};

/** Ritmo en segundos por km → "5:12 /km" */
export const fmtPace = (secPerKm: number, unit = '/km'): string => {
  if (!isFinite(secPerKm) || secPerKm <= 0) return '—';
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s === 60 ? 59 : s).padStart(2, '0')} ${unit}`;
};

export const fmtNumber = (n: number, digits = 0): string =>
  n.toLocaleString('es-ES', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

// ───────── Unidades de peso (los datos se guardan siempre en kg) ─────────
const LB = 2.20462;
let unit: 'kg' | 'lb' = 'kg';
export const setWeightUnit = (u: 'kg' | 'lb') => {
  unit = u;
};
export const weightUnit = () => unit;
/** kg → unidad del usuario (lb redondeadas a 0,5). */
export const toUserWeight = (kg: number): number => (unit === 'lb' ? Math.round(kg * LB * 2) / 2 : kg);
/** unidad del usuario → kg. */
export const fromUserWeight = (v: number): number => (unit === 'lb' ? Math.round((v / LB) * 100) / 100 : v);
export const fmtW = (kg: number, digits = 1): string => `${fmtNumber(toUserWeight(kg), digits)} ${unit}`;
export const fmtKg = fmtW;

export const fmtVolume = (kg: number): string => {
  const v = toUserWeight(kg);
  if (unit === 'lb') return v >= 20_000 ? `${fmtNumber(v / 1000, 1)}k lb` : `${fmtNumber(v)} lb`;
  return kg >= 10_000 ? `${fmtNumber(kg / 1000, 1)} t` : `${fmtNumber(kg)} kg`;
};

export const plural = (n: number, one: string, many: string) => `${fmtNumber(n)} ${n === 1 ? one : many}`;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
