import type { ExerciseEntry, WorkoutLog } from '@/domain/types';
import { getExercise } from './exerciseLookup';
import { workingSets } from './metrics';
import { fmtW } from '@/utils/format';

export const parseRange = (reps: string): [number, number] | null => {
  const m = reps.match(/(\d+)\s*(?:-|–)\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  const n = reps.match(/(\d+)/);
  return n ? [Number(n[1]), Number(n[1])] : null;
};

export interface Suggestion {
  kind: 'first' | 'increase' | 'repeat' | 'add_reps' | 'deload' | 'harder_variant';
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  message: string;
  harderId?: string;
}

const LOWER = new Set(['squat', 'hinge', 'lunge', 'hip_extension', 'knee_flexion', 'knee_extension', 'calf', 'hip_adduction']);

const roundTo = (v: number, step: number) => Math.round(v / step) * step;

/** Historial de un ejercicio, del más reciente al más antiguo. */
export const exerciseHistory = (logs: WorkoutLog[], exerciseId: string, excludeLogId?: string) =>
  logs
    .filter((l) => l.id !== excludeLogId && l.gym?.exercises.some((e) => e.exerciseId === exerciseId && workingSets(e).length))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((l) => ({ log: l, entry: l.gym!.exercises.find((e) => e.exerciseId === exerciseId && workingSets(e).length) as ExerciseEntry }));

/**
 * Progresión doble: primero se suben repeticiones dentro del rango; cuando todas
 * las series alcanzan el máximo con esfuerzo controlado (RPE ≤ 8,5), se sube la carga.
 * Dos sesiones seguidas sin llegar al mínimo → descarga del 10 %.
 */
export const suggestNext = (logs: WorkoutLog[], exerciseId: string, targetReps = '8-12'): Suggestion => {
  const ex = getExercise(exerciseId);
  const hist = exerciseHistory(logs, exerciseId);
  if (!ex || !hist.length) return { kind: 'first', message: 'Primera vez: elige una carga con la que te sobren 2–3 repeticiones.' };

  const range = parseRange(targetReps) ?? parseRange(ex.rec.reps) ?? [8, 12];
  const [low, high] = range;
  const last = workingSets(hist[0].entry);

  if (ex.metric === 'time') {
    const best = Math.max(...last.map((s) => s.durationSec ?? 0));
    return { kind: 'add_reps', durationSec: best + 5, message: `Última vez: ${best} s. Prueba ${best + 5} s.` };
  }

  const weights = last.map((s) => s.weightKg ?? 0);
  const topWeight = Math.max(...weights);
  const repsAtTop = last.filter((s) => (s.weightKg ?? 0) === topWeight).map((s) => s.reps ?? 0);
  const rpes = last.map((s) => s.rpe).filter((x): x is number => typeof x === 'number');
  const avgRpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : undefined;

  if (topWeight <= 0) {
    // Peso corporal
    const minReps = Math.min(...last.map((s) => s.reps ?? 0));
    if (minReps >= high && ex.harder) {
      const h = getExercise(ex.harder);
      return { kind: 'harder_variant', harderId: ex.harder, reps: low, message: `Dominas el rango (${high} reps). Prueba ${h?.name ?? 'la variante avanzada'}.` };
    }
    return { kind: 'add_reps', reps: minReps + 1, message: `Última vez: mínimo ${minReps} reps. Objetivo: ${minReps + 1} en cada serie.` };
  }

  const allTop = repsAtTop.every((r) => r >= high);
  const anyBelow = repsAtTop.some((r) => r < low);
  const step = ex.equipment.includes('dumbbells') ? 2 : LOWER.has(ex.pattern) ? 5 : 2.5;

  if (allTop && (avgRpe === undefined || avgRpe <= 8.5)) {
    const inc = Math.min(step, Math.max(1, roundTo(topWeight * 0.05, 0.5)));
    const next = roundTo(topWeight + Math.max(inc, step === 2 ? 2 : 2.5), step === 2 ? 1 : 2.5);
    return { kind: 'increase', weightKg: next, reps: low, message: `Llegaste al máximo del rango (${high}+ reps) en todas las series. Sube a ${fmtW(next)} y vuelve a ${low} reps.` };
  }

  if (anyBelow) {
    const prev = hist[1] ? workingSets(hist[1].entry) : [];
    const prevTop = prev.length ? Math.max(...prev.map((s) => s.weightKg ?? 0)) : 0;
    const prevBelow = prev.length && prevTop === topWeight && prev.some((s) => (s.reps ?? 0) < low);
    if (prevBelow) {
      const d = roundTo(topWeight * 0.9, 2.5);
      return { kind: 'deload', weightKg: d, reps: high, message: `Dos sesiones sin llegar a ${low} reps. Baja a ${fmtW(d)} y reconstruye.` };
    }
    return { kind: 'repeat', weightKg: topWeight, reps: low, message: `Mantén ${fmtW(topWeight)} y busca llegar a ${low} reps en todas las series.` };
  }

  const minReps = Math.min(...repsAtTop);
  return { kind: 'add_reps', weightKg: topWeight, reps: Math.min(high, minReps + 1), message: `Mantén ${fmtW(topWeight)} y suma una repetición (${Math.min(high, minReps + 1)}).` };
};
