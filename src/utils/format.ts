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

export const fmtKg = (kg: number): string => `${fmtNumber(kg, 1)} kg`;

export const fmtVolume = (kg: number): string =>
  kg >= 10_000 ? `${fmtNumber(kg / 1000, 1)} t` : `${fmtNumber(kg)} kg`;

export const plural = (n: number, one: string, many: string) => `${fmtNumber(n)} ${n === 1 ? one : many}`;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
