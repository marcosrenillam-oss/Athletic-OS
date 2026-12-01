import type { ISODate, MuscleId, MuscleRankId, WorkoutLog } from '@/domain/types';
import { MUSCLES } from '@/data/catalog';
import { addDays, startOfWeek, today } from '@/utils/date';
import { muscleSets } from './metrics';
import { isValidLog } from './validity';

/**
 * Nivel de trabajo muscular registrado (NO es una valoración física ni un escáner).
 * Criterios:
 *  - Sin datos: < 4 semanas de historial o < 4 series en los últimos 28 días.
 *  - El nivel compara la media de series efectivas semanales (últimas 4 semanas)
 *    con el rango orientativo del músculo y exige constancia en el tiempo:
 *      Iniciación: por debajo del mínimo recomendado.
 *      Buen nivel: dentro del rango recomendado.
 *      Avanzado: ≥ 70 % del máximo y ≥ 8 semanas trabajándolo.
 *      Élite: ≥ 90 % del máximo y ≥ 12 de las últimas 15 semanas en rango.
 */
export interface MuscleStatus {
  id: MuscleId;
  rank: MuscleRankId;
  weeklyAvg: number; // series/semana (últimas 4)
  last7: number;
  total: number; // series acumuladas totales
  weeksTrained: number;
  lastTrained?: ISODate;
  weekly: { from: ISODate; sets: number }[]; // 12 semanas
}

export const computeMuscleStatus = (logs: WorkoutLog[], ref: ISODate = today()): Record<MuscleId, MuscleStatus> => {
  const valid = logs.filter(isValidLog);
  const first = valid.map((l) => l.date).sort()[0];
  const historyWeeks = first ? Math.floor((new Date(ref).getTime() - new Date(first).getTime()) / (7 * 86_400_000)) : 0;
  const thisWeek = startOfWeek(ref);
  const weekStarts = Array.from({ length: 16 }, (_, i) => addDays(thisWeek, -7 * (15 - i)));

  const perWeek: Record<string, Partial<Record<MuscleId, number>>> = {};
  const totals: Partial<Record<MuscleId, number>> = {};
  const last: Partial<Record<MuscleId, ISODate>> = {};
  const last7: Partial<Record<MuscleId, number>> = {};
  const weeksSeen: Partial<Record<MuscleId, Set<string>>> = {};

  for (const l of valid) {
    const ms = muscleSets(l);
    const w = startOfWeek(l.date);
    const bucket = (perWeek[w] ??= {});
    for (const [m, n] of Object.entries(ms) as [MuscleId, number][]) {
      bucket[m] = (bucket[m] ?? 0) + n;
      totals[m] = (totals[m] ?? 0) + n;
      if (!last[m] || l.date > last[m]!) last[m] = l.date;
      if (l.date > addDays(ref, -7) && l.date <= ref) last7[m] = (last7[m] ?? 0) + n;
      (weeksSeen[m] ??= new Set()).add(w);
    }
  }

  const out = {} as Record<MuscleId, MuscleStatus>;
  for (const def of MUSCLES) {
    const m = def.id;
    const [lo, hi] = def.weeklySets;
    // Últimas 4 semanas completas + la actual parcial ponderada → usamos 4 últimas semanas cerradas
    const recent = weekStarts.slice(-5, -1).map((w) => perWeek[w]?.[m] ?? 0);
    const weeklyAvg = Math.round((recent.reduce((a, b) => a + b, 0) / 4) * 10) / 10;
    const sets28 = recent.reduce((a, b) => a + b, 0);
    const inRange16 = weekStarts.slice(0, -1).filter((w) => (perWeek[w]?.[m] ?? 0) >= lo).length;
    const weeksTrained = weeksSeen[m]?.size ?? 0;

    let rank: MuscleRankId = 'none';
    if (historyWeeks >= 4 && sets28 >= 4) {
      if (weeklyAvg >= hi * 0.9 && inRange16 >= 12) rank = 'elite';
      else if (weeklyAvg >= hi * 0.7 && weeksTrained >= 8) rank = 'advanced';
      else if (weeklyAvg >= lo) rank = 'good';
      else rank = 'beginner';
    }
    out[m] = {
      id: m,
      rank,
      weeklyAvg,
      last7: Math.round((last7[m] ?? 0) * 10) / 10,
      total: Math.round((totals[m] ?? 0) * 10) / 10,
      weeksTrained,
      lastTrained: last[m],
      weekly: weekStarts.slice(-12).map((w) => ({ from: w, sets: Math.round((perWeek[w]?.[m] ?? 0) * 10) / 10 })),
    };
  }
  return out;
};

/** Equilibrio empuje/tirón y anterior/posterior a partir de las últimas 4 semanas. */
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
