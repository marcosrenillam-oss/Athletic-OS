import type { ISODate, SportId, WorkoutLog } from '@/domain/types';
import { addDays, addMonths, diffDays, startOfMonth, startOfWeek, today } from '@/utils/date';
import { distanceKm, logVolume, countWorkingSets } from './metrics';
import { isValidLog } from './validity';

export const validLogs = (logs: WorkoutLog[]) => logs.filter(isValidLog);

export interface PeriodSummary {
  sessions: number;
  minutes: number;
  volumeKg: number;
  sets: number;
  distanceKm: number;
  kcal: number;
  activeDays: number;
  bySport: Partial<Record<SportId, { sessions: number; minutes: number }>>;
}

/** MET orientativos (Compendium of Physical Activities) para estimar calorías. */
const MET: Record<SportId, number> = {
  gym: 5,
  home: 5,
  calisthenics: 5.5,
  football: 7,
  running: 9.8,
  swimming: 7,
  cycling: 7.5,
  mobility: 2.5,
  recovery: 2.5,
  other: 6,
};

export const estimateKcal = (log: WorkoutLog, weightKg?: number): number => {
  if (!weightKg) return 0;
  const intensityAdj = log.rpe ? 0.7 + log.rpe * 0.05 : 1;
  return Math.round(MET[log.sport] * intensityAdj * weightKg * (log.durationMin / 60));
};

export const summarize = (logs: WorkoutLog[], from: ISODate, to: ISODate, weightKg?: number): PeriodSummary => {
  const s: PeriodSummary = { sessions: 0, minutes: 0, volumeKg: 0, sets: 0, distanceKm: 0, kcal: 0, activeDays: 0, bySport: {} };
  const days = new Set<string>();
  for (const l of logs) {
    if (l.date < from || l.date > to || !isValidLog(l)) continue;
    s.sessions += 1;
    s.minutes += l.durationMin;
    s.volumeKg += logVolume(l);
    s.sets += countWorkingSets(l);
    s.distanceKm += l.sport === 'cycling' ? 0 : distanceKm(l);
    s.kcal += estimateKcal(l, weightKg);
    days.add(l.date);
    const b = (s.bySport[l.sport] ??= { sessions: 0, minutes: 0 });
    b.sessions += 1;
    b.minutes += l.durationMin;
  }
  s.activeDays = days.size;
  return s;
};

export type Period = 'week' | 'month' | 'year';

export const periodBounds = (p: Period, ref: ISODate = today(), offset = 0): { from: ISODate; to: ISODate } => {
  if (p === 'week') {
    const from = addDays(startOfWeek(ref), offset * 7);
    return { from, to: addDays(from, 6) };
  }
  if (p === 'month') {
    const from = addMonths(startOfMonth(ref), offset);
    return { from, to: addDays(addMonths(from, 1), -1) };
  }
  const y = Number(ref.slice(0, 4)) + offset;
  return { from: `${y}-01-01`, to: `${y}-12-31` };
};

export interface SeriesPoint {
  label: string;
  from: ISODate;
  value: number;
}

/** Serie temporal de una métrica agrupada por semanas o meses. */
export const series = (
  logs: WorkoutLog[],
  bucket: 'week' | 'month',
  count: number,
  metric: (l: WorkoutLog) => number,
  ref: ISODate = today(),
): SeriesPoint[] => {
  const pts: SeriesPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const { from, to } = periodBounds(bucket, ref, -i);
    let v = 0;
    for (const l of logs) if (l.date >= from && l.date <= to && isValidLog(l)) v += metric(l);
    const label = bucket === 'week' ? `${Number(from.slice(8))}/${Number(from.slice(5, 7))}` : ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][Number(from.slice(5, 7)) - 1];
    pts.push({ label, from, value: v });
  }
  return pts;
};

/**
 * Racha: días consecutivos con actividad válida. Se permite que hoy aún no
 * haya actividad sin romper la racha (cuenta hasta ayer).
 */
export const streak = (logs: WorkoutLog[], ref: ISODate = today()) => {
  const days = new Set(validLogs(logs).map((l) => l.date));
  let cur = days.has(ref) ? ref : addDays(ref, -1);
  let n = 0;
  while (days.has(cur)) {
    n += 1;
    cur = addDays(cur, -1);
  }
  // Racha semanal: semanas consecutivas con ≥ 2 sesiones
  const weekCounts: Record<string, number> = {};
  for (const l of validLogs(logs)) weekCounts[startOfWeek(l.date)] = (weekCounts[startOfWeek(l.date)] ?? 0) + 1;
  let w = startOfWeek(ref);
  if ((weekCounts[w] ?? 0) < 2) w = addDays(w, -7);
  let weeks = 0;
  while ((weekCounts[w] ?? 0) >= 2) {
    weeks += 1;
    w = addDays(w, -7);
  }
  // Mejor racha diaria histórica
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && diffDays(d, prev) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { days: n, weeks, best };
};

export const lastLogFor = (logs: WorkoutLog[], predicate: (l: WorkoutLog) => boolean) =>
  [...logs].filter(predicate).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
