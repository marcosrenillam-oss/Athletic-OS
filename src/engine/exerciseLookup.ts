import type { Exercise } from '@/domain/types';
import { EXERCISE_MAP } from '@/data/exercises';

/**
 * Registro de ejercicios: catálogo + personalizados del usuario.
 * El store llama a setCustomExercises cuando cambian.
 */
let custom: Record<string, Exercise> = {};

export const setCustomExercises = (list: Exercise[]) => {
  custom = Object.fromEntries(list.map((x) => [x.id, x]));
};

export const getExercise = (id: string): Exercise | undefined => custom[id] ?? EXERCISE_MAP[id];

export const allExercises = (): Exercise[] => [...Object.values(EXERCISE_MAP), ...Object.values(custom)];

export const exerciseName = (id: string): string => getExercise(id)?.name ?? 'Ejercicio eliminado';
