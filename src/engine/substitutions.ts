import type { EquipmentId, Exercise } from '@/domain/types';
import { allExercises, getExercise } from './exerciseLookup';

export const hasEquipment = (ex: Exercise, available: EquipmentId[]) =>
  ex.equipment.every((e) => e === 'none' || e === 'mat' || available.includes(e));

/**
 * Sustituciones derivadas: mismo patrón de movimiento y solapamiento de músculos
 * principales. Puntúa por similitud muscular, material disponible y dificultad.
 */
export const substitutes = (
  exerciseId: string,
  opts: { equipment?: EquipmentId[]; exclude?: string[]; limit?: number } = {},
): Exercise[] => {
  const base = getExercise(exerciseId);
  if (!base) return [];
  const exclude = new Set([exerciseId, ...(opts.exclude ?? [])]);
  const scored = allExercises()
    .filter((c) => !exclude.has(c.id) && (c.pattern === base.pattern || c.primary.some((m) => base.primary.includes(m))))
    .filter((c) => !opts.equipment || hasEquipment(c, opts.equipment))
    .map((c) => {
      const overlap = c.primary.filter((m) => base.primary.includes(m)).length / Math.max(base.primary.length, 1);
      const score = (c.pattern === base.pattern ? 3 : 0) + overlap * 2 - Math.abs(c.difficulty - base.difficulty) * 0.5;
      return { c, score };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, opts.limit ?? 6).map((x) => x.c);
};

/** Alternativa para casa: la definida a mano o la mejor sustitución sin material de gimnasio. */
export const homeAlternative = (exerciseId: string): Exercise | undefined => {
  const ex = getExercise(exerciseId);
  if (!ex) return undefined;
  if (ex.homeAlt) return getExercise(ex.homeAlt);
  if (hasEquipment(ex, ['none', 'bands', 'dumbbells'])) return undefined;
  return substitutes(exerciseId, { equipment: ['none', 'bands', 'dumbbells'], limit: 1 })[0];
};
