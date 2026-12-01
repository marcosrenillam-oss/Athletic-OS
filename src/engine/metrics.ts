import type { ExerciseEntry, MuscleId, SetEntry, WorkoutLog } from '@/domain/types';
import { getExercise } from './exerciseLookup';

export const isWorkingSet = (s: SetEntry): boolean =>
  s.done && s.type !== 'warmup' && ((s.reps ?? 0) > 0 || (s.durationSec ?? 0) > 0 || (s.distanceM ?? 0) > 0);

export const workingSets = (e: ExerciseEntry): SetEntry[] => e.sets.filter(isWorkingSet);

export const countWorkingSets = (log: WorkoutLog): number =>
  (log.gym?.exercises ?? []).reduce((n, e) => n + workingSets(e).length, 0);

/** Volumen de carga (kg × reps) de las series efectivas. */
export const exerciseVolume = (e: ExerciseEntry): number =>
  workingSets(e).reduce((v, s) => v + (s.weightKg ?? 0) * (s.reps ?? 0), 0);

export const logVolume = (log: WorkoutLog): number =>
  (log.gym?.exercises ?? []).reduce((v, e) => v + exerciseVolume(e), 0);

export const logReps = (log: WorkoutLog): number =>
  (log.gym?.exercises ?? []).reduce((n, e) => n + workingSets(e).reduce((r, s) => r + (s.reps ?? 0), 0), 0);

/** Series efectivas por músculo: 1 para primarios, 0,5 para secundarios. */
export const muscleSets = (log: WorkoutLog, customLookup?: (id: string) => ReturnType<typeof getExercise>) => {
  const out: Partial<Record<MuscleId, number>> = {};
  for (const e of log.gym?.exercises ?? []) {
    const ex = (customLookup ?? getExercise)(e.exerciseId);
    if (!ex) continue;
    const n = workingSets(e).length;
    if (!n) continue;
    for (const m of ex.primary) out[m] = (out[m] ?? 0) + n;
    for (const m of ex.secondary) out[m] = (out[m] ?? 0) + n * 0.5;
  }
  return out;
};

/** Epley, limitado a 12 repeticiones para no sobrestimar. */
export const e1rm = (weight: number, reps: number): number =>
  reps <= 0 || weight <= 0 ? 0 : reps === 1 ? weight : reps > 12 ? 0 : weight * (1 + reps / 30);

export const distanceKm = (log: WorkoutLog): number =>
  log.run?.distanceKm ?? log.cycling?.distanceKm ?? (log.swim ? log.swim.distanceM / 1000 : 0);

/** Carga interna de la sesión (sRPE): minutos × RPE. */
export const sessionLoad = (log: WorkoutLog): number => Math.round(log.durationMin * (log.rpe ?? defaultRpe(log)));

const defaultRpe = (log: WorkoutLog): number => {
  switch (log.sport) {
    case 'mobility':
    case 'recovery':
      return 2;
    case 'football':
      return log.football?.kind === 'match' ? 7 : 6;
    default:
      return 5;
  }
};
