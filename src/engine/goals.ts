import type { Goal, WorkoutLog } from '@/domain/types';
import { periodBounds, summarize } from './stats';
import type { RecordsResult } from './records';
import { exerciseName } from './exerciseLookup';
import { fmtW, toUserWeight, weightUnit } from '@/utils/format';

export interface GoalProgress {
  current: number;
  target: number;
  ratio: number;
  label: string;
  done: boolean;
}

export const GOAL_KINDS: { id: Goal['kind']; name: string; unit: string }[] = [
  { id: 'weekly_sessions', name: 'Sesiones por semana', unit: 'sesiones' },
  { id: 'weekly_minutes', name: 'Minutos por semana', unit: 'min' },
  { id: 'exercise_weight', name: 'Carga en un ejercicio', unit: 'kg' },
  { id: 'run_distance', name: 'Distancia en una carrera', unit: 'km' },
  { id: 'custom', name: 'Personalizado (manual)', unit: '' },
];

export const goalTitle = (g: Pick<Goal, 'kind' | 'target' | 'exerciseId' | 'title'>) => {
  switch (g.kind) {
    case 'weekly_sessions':
      return `${g.target} sesiones por semana`;
    case 'weekly_minutes':
      return `${g.target} min por semana`;
    case 'exercise_weight':
      return `${exerciseName(g.exerciseId ?? '')}: ${fmtW(g.target)}`;
    case 'run_distance':
      return `Correr ${g.target} km seguidos`;
    default:
      return g.title || 'Objetivo';
  }
};

export const goalProgress = (g: Goal, logs: WorkoutLog[], records: RecordsResult): GoalProgress => {
  let current = 0;
  let unit = '';
  if (g.kind === 'weekly_sessions' || g.kind === 'weekly_minutes') {
    const { from, to } = periodBounds('week');
    const s = summarize(logs, from, to);
    current = g.kind === 'weekly_sessions' ? s.sessions : s.minutes;
    unit = g.kind === 'weekly_sessions' ? '' : ' min';
  } else if (g.kind === 'exercise_weight') {
    current = records.best[`ex:${g.exerciseId}:weight`]?.value ?? 0;
    unit = ` ${weightUnit()}`;
  } else if (g.kind === 'run_distance') {
    current = records.best['run:longest']?.value ?? 0;
    unit = ' km';
  } else current = g.manualProgress ?? 0;
  const ratio = g.target > 0 ? Math.min(1, current / g.target) : 0;
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  const show = (n: number) => fmt(g.kind === 'exercise_weight' ? toUserWeight(n) : n);
  return { current, target: g.target, ratio, label: `${show(current)}/${show(g.target)}${unit}`, done: current >= g.target };
};
