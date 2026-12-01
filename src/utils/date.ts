import type { ISODate } from '@/domain/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha local en formato YYYY-MM-DD (no UTC: evita saltos de día de madrugada). */
export const toISODate = (d: Date = new Date()): ISODate =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = (): ISODate => toISODate(new Date());

export const parseISODate = (s: ISODate): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s: ISODate, n: number): ISODate => {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

export const diffDays = (a: ISODate, b: ISODate): number =>
  Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86_400_000);

/** 0 = lunes … 6 = domingo */
export const weekdayIndex = (s: ISODate): number => (parseISODate(s).getDay() + 6) % 7;

export const startOfWeek = (s: ISODate): ISODate => addDays(s, -weekdayIndex(s));

export const startOfMonth = (s: ISODate): ISODate => `${s.slice(0, 7)}-01`;

export const daysInMonth = (s: ISODate): number => {
  const d = parseISODate(s);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
};

export const addMonths = (s: ISODate, n: number): ISODate => {
  const d = parseISODate(startOfMonth(s));
  d.setMonth(d.getMonth() + n);
  return toISODate(d);
};

export const range = (from: ISODate, days: number): ISODate[] =>
  Array.from({ length: days }, (_, i) => addDays(from, i));

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const monthName = (s: ISODate) => MONTHS[parseISODate(s).getMonth()];
export const monthShort = (s: ISODate) => MONTHS_SHORT[parseISODate(s).getMonth()];

export const formatDate = (s: ISODate, opts: { weekday?: boolean; year?: boolean } = {}): string => {
  const d = parseISODate(s);
  const base = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  const wd = opts.weekday ? `${DAYS[d.getDay()].slice(0, 3)}, ` : '';
  const yr = opts.year ? ` ${d.getFullYear()}` : '';
  return wd + base + yr;
};

export const relativeDay = (s: ISODate, ref: ISODate = today()): string => {
  const n = diffDays(s, ref);
  if (n === 0) return 'Hoy';
  if (n === -1) return 'Ayer';
  if (n === 1) return 'Mañana';
  if (n > 1 && n < 7) {
    const d = DAYS[parseISODate(s).getDay()];
    return d.charAt(0).toUpperCase() + d.slice(1);
  }
  return formatDate(s, { weekday: true });
};

export const greeting = (d = new Date()): string => {
  const h = d.getHours();
  if (h < 6) return 'Buenas noches';
  if (h < 13) return 'Buenos días';
  if (h < 21) return 'Buenas tardes';
  return 'Buenas noches';
};
