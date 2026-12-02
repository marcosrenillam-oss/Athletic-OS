import type { ISODate, MuscleId, MuscleRankId, SportId, WorkoutLog } from '@/domain/types';
import { MUSCLES } from '@/data/catalog';
import { addDays, diffDays, startOfWeek, today } from '@/utils/date';
import { muscleSets } from './metrics';
import { isValidLog } from './validity';

/**
 * Estado muscular a partir de TODO lo que entrenas (no es una valoración física ni un escáner).
 *
 * Unidad común: "series equivalentes" por semana.
 *  - Gimnasio, casa y calistenia: series efectivas reales (1 para el músculo principal, 0,5 para el secundario).
 *  - Resto de deportes: estimación por cada 30 min según los músculos que trabaja el deporte,
 *    ajustada por la intensidad (RPE). Es orientativo: correr 30 min no equivale a una sesión de
 *    fuerza, pero sí es trabajo real para esos músculos.
 *
 * Estado (media semanal frente al rango orientativo del músculo):
 *  - A mejorar: por debajo del mínimo recomendado.
 *  - Regular: entre el mínimo y la mitad del rango.
 *  - Bien: por encima de la mitad del rango.
 *  - Sin trabajar: ninguna carga en las últimas semanas.
 * Cuenta desde la primera sesión: con poco historial la media se calcula sobre 7 días.
 * Rango (constancia en el tiempo): iniciación, buen nivel, avanzado, élite.
 * Nivel numérico: sube con todo el trabajo acumulado de cada músculo, en cualquier deporte.
 */

/** Series equivalentes acumuladas para alcanzar cada nivel: 2·n·(n−1) → N2 = 4, N3 = 12, N4 = 24, N5 = 40… */
const levelNeed = (n: number) => 2 * n * (n - 1);
export const muscleLevel = (total: number) => {
  // Sin trabajo no hay nivel; la primera sesión que lo trabaja ya lo pone en nivel 1
  if (total <= 0) return { level: 0, progress: 0, toNext: 4, next: 4 };
  let level = 1;
  while (total >= levelNeed(level + 1)) level++;
  const from = levelNeed(level);
  const to = levelNeed(level + 1);
  return { level, progress: (total - from) / (to - from), toNext: Math.round((to - total) * 10) / 10, next: to };
};

type Load = Partial<Record<MuscleId, number>>;

/** Series equivalentes por cada 30 minutos de cada deporte (a intensidad media). */
const SPORT_LOAD: Partial<Record<SportId, Load>> = {
  running: { quads: 1.5, hamstrings: 1.2, glutes: 1.2, calves: 2, adductors: 0.4, abs: 0.4, obliques: 0.3 },
  football: { quads: 1.6, hamstrings: 1.4, glutes: 1.2, adductors: 1.2, calves: 1.4, abs: 0.6, obliques: 0.6 },
  swimming: { lats: 1.6, delts_front: 1, delts_side: 0.6, delts_rear: 0.6, chest: 0.8, triceps: 0.8, upper_back: 1, abs: 0.6, quads: 0.4, glutes: 0.3, calves: 0.3 },
  cycling: { quads: 2, glutes: 1.2, calves: 1, hamstrings: 0.6, adductors: 0.2 },
  other: { delts_front: 0.6, delts_side: 0.4, forearms: 0.8, obliques: 0.8, quads: 1, calves: 1, glutes: 0.6, adductors: 0.6 },
};

const STROKE_EXTRA: Record<string, Load> = {
  breaststroke: { adductors: 0.8, quads: 0.4, chest: 0.4 },
  butterfly: { abs: 0.4, delts_front: 0.3, lower_back: 0.3 },
  backstroke: { delts_rear: 0.3, upper_back: 0.2 },
};

const intensity = (rpe?: number) => (rpe ? 0.6 + Math.min(10, Math.max(1, rpe)) * 0.08 : 1);

/** Carga muscular de una sesión (series equivalentes), sea del deporte que sea. */
export const logMuscleLoad = (log: WorkoutLog): Load => {
  if (log.gym) return muscleSets(log);
  const base = SPORT_LOAD[log.sport];
  if (!base) return {}; // movilidad y recuperación no cuentan como carga
  const extra = log.swim ? STROKE_EXTRA[log.swim.stroke] ?? {} : log.cycling?.type === 'mtb' ? { abs: 0.3, forearms: 0.3 } : {};
  const minutes = log.football ? log.football.minutes : log.durationMin;
  const k = (minutes / 30) * intensity(log.rpe);
  const out: Load = {};
  for (const [m, v] of Object.entries(base) as [MuscleId, number][]) out[m] = v * k;
  for (const [m, v] of Object.entries(extra) as [MuscleId, number][]) out[m] = (out[m] ?? 0) + v * k;
  return out;
};

export type MuscleState = 'none' | 'low' | 'ok' | 'good';

export const MUSCLE_STATE: Record<MuscleState, { name: string; color: string }> = {
  good: { name: 'Bien', color: '#3ddc84' },
  ok: { name: 'Regular', color: '#f5c84b' },
  low: { name: 'A mejorar', color: '#ff6b4a' },
  none: { name: 'Sin trabajar', color: '#5b6170' },
};

export interface MuscleStatus {
  id: MuscleId;
  state: MuscleState;
  score: number; // 0–100 respecto al máximo del rango
  rank: MuscleRankId;
  weeklyAvg: number; // series equivalentes/semana (últimas 4 semanas)
  last7: number;
  total: number;
  weeksTrained: number;
  lastTrained?: ISODate;
  daysSince?: number;
  level: number; // nivel por trabajo acumulado
  levelProgress: number; // 0–1 hacia el siguiente
  toNext: number; // series equivalentes que faltan
  bySport: Partial<Record<SportId, number>>; // reparto de la carga de las últimas 4 semanas
  weekly: { from: ISODate; sets: number }[]; // 12 semanas
}

export const computeMuscleStatus = (logs: WorkoutLog[], ref: ISODate = today()): Record<MuscleId, MuscleStatus> => {
  const valid = logs.filter((l) => isValidLog(l) && l.date <= ref);
  const first = valid.map((l) => l.date).sort()[0];
  const historyDays = first ? diffDays(ref, first) + 1 : 0;
  const historyWeeks = Math.floor(historyDays / 7);
  const thisWeek = startOfWeek(ref);
  const weekStarts = Array.from({ length: 16 }, (_, i) => addDays(thisWeek, -7 * (15 - i)));
  const windowDays = Math.min(28, Math.max(7, historyDays));
  const windowFrom = addDays(ref, -(windowDays - 1));

  const perWeek: Record<string, Load> = {};
  const totals: Load = {};
  const recent: Load = {};
  const last: Partial<Record<MuscleId, ISODate>> = {};
  const last7: Load = {};
  const weeksSeen: Partial<Record<MuscleId, Set<string>>> = {};
  const bySport: Partial<Record<MuscleId, Partial<Record<SportId, number>>>> = {};

  for (const l of valid) {
    const load = logMuscleLoad(l);
    const w = startOfWeek(l.date);
    const bucket = (perWeek[w] ??= {});
    for (const [m, n] of Object.entries(load) as [MuscleId, number][]) {
      if (n <= 0) continue;
      bucket[m] = (bucket[m] ?? 0) + n;
      totals[m] = (totals[m] ?? 0) + n;
      if (l.date >= windowFrom) {
        recent[m] = (recent[m] ?? 0) + n;
        const s = (bySport[m] ??= {});
        s[l.sport] = (s[l.sport] ?? 0) + n;
      }
      if (!last[m] || l.date > last[m]!) last[m] = l.date;
      if (l.date > addDays(ref, -7)) last7[m] = (last7[m] ?? 0) + n;
      (weeksSeen[m] ??= new Set()).add(w);
    }
  }

  const out = {} as Record<MuscleId, MuscleStatus>;
  for (const def of MUSCLES) {
    const m = def.id;
    const [lo, hi] = def.weeklySets;
    const weeklyAvg = Math.round(((recent[m] ?? 0) / (windowDays / 7)) * 10) / 10;
    const mid = (lo + hi) / 2;
    const state: MuscleState = !(recent[m] ?? 0) ? 'none' : weeklyAvg >= mid ? 'good' : weeklyAvg >= lo ? 'ok' : 'low';
    const inRange16 = weekStarts.slice(0, -1).filter((w) => (perWeek[w]?.[m] ?? 0) >= lo).length;
    const weeksTrained = weeksSeen[m]?.size ?? 0;
    let rank: MuscleRankId = 'none';
    if ((totals[m] ?? 0) > 0) {
      rank = 'beginner';
      if (historyWeeks >= 4 && weeklyAvg >= hi * 0.9 && inRange16 >= 12) rank = 'elite';
      else if (historyWeeks >= 4 && weeklyAvg >= hi * 0.7 && weeksTrained >= 8) rank = 'advanced';
      else if (historyWeeks >= 2 && weeklyAvg >= lo && weeksTrained >= 2) rank = 'good';
    }
    const lv = muscleLevel(totals[m] ?? 0);
    out[m] = {
      id: m,
      state,
      score: Math.min(100, Math.round((weeklyAvg / hi) * 100)),
      rank,
      weeklyAvg,
      last7: Math.round((last7[m] ?? 0) * 10) / 10,
      total: Math.round((totals[m] ?? 0) * 10) / 10,
      weeksTrained,
      lastTrained: last[m],
      daysSince: last[m] ? diffDays(ref, last[m]!) : undefined,
      level: lv.level,
      levelProgress: lv.progress,
      toNext: lv.toNext,
      bySport: bySport[m] ?? {},
      weekly: weekStarts.slice(-12).map((w) => ({ from: w, sets: Math.round((perWeek[w]?.[m] ?? 0) * 10) / 10 })),
    };
  }
  return out;
};

/** Equilibrio empuje/tirón, anterior/posterior y superior/inferior (series equivalentes/semana). */
export const balance = (status: Record<MuscleId, MuscleStatus>) => {
  const sum = (ids: MuscleId[]) => ids.reduce((s, id) => s + status[id].weeklyAvg, 0);
  const push = sum(['chest', 'delts_front', 'triceps']);
  const pull = sum(['lats', 'upper_back', 'delts_rear', 'biceps']);
  const anterior = sum(['quads']);
  const posterior = sum(['hamstrings', 'glutes']);
  const upper = sum(['chest', 'lats', 'upper_back', 'delts_front', 'delts_side', 'delts_rear', 'biceps', 'triceps']);
  const lower = sum(['quads', 'hamstrings', 'glutes', 'calves', 'adductors']);
  return { push, pull, anterior, posterior, upper, lower };
};
