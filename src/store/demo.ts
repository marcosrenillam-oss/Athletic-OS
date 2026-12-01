import type { ExerciseEntry, PlannedSession, RecoveryLog, SetEntry, WorkoutLog } from '@/domain/types';
import { addDays, startOfWeek, today } from '@/utils/date';
import { useStore } from './store';
import { generateOptions } from '@/engine/generator';
import { requestFromProfile } from '@/engine/planner';

/**
 * Datos de DEMOSTRACIÓN claramente identificados (ids con prefijo "demo_").
 * Sirven para explorar la app; se pueden borrar en Perfil → Datos.
 */
export const DEMO_PREFIX = 'demo_';

let k = 0;
const id = (p: string) => `${DEMO_PREFIX}${p}_${(k++).toString(36)}`;

const sets = (n: number, reps: number, kg?: number, rpe?: number): SetEntry[] =>
  Array.from({ length: n }, () => ({ id: id('s'), type: 'normal' as const, reps, weightKg: kg, rpe, done: true }));

const ex = (exerciseId: string, s: SetEntry[], restSec = 90): ExerciseEntry => ({ id: id('e'), exerciseId, restSec, sets: s });

export const buildDemo = (ref = today()) => {
  const logs: WorkoutLog[] = [];
  const recovery: RecoveryLog[] = [];
  const weeks = 10;
  const start = addDays(startOfWeek(ref), -7 * weeks);
  for (let w = 0; w < weeks; w++) {
    const wk = addDays(start, w * 7);
    const p = w * 2.5; // progresión lineal suave
    const push = (date: string, l: Omit<WorkoutLog, 'id' | 'date' | 'startedAt'>, hour = 18) =>
      date < ref && logs.push({ ...l, id: id('log'), date, startedAt: `${date}T${String(hour).padStart(2, '0')}:00:00.000Z` });

    push(addDays(wk, 0), {
      sport: 'gym', title: 'Tren superior', durationMin: 62, rpe: 7,
      gym: { exercises: [ex('bench_press', sets(4, w % 3 === 2 ? 6 : 8, 50 + p, 8), 150), ex('db_row', sets(3, 10, 20 + Math.floor(w / 2) * 2, 7)), ex('db_shoulder_press', sets(3, 10, 14 + Math.floor(w / 3) * 2, 8)), ex('lat_pulldown', sets(3, 12, 45 + p, 7)), ex('lateral_raise', sets(3, 15, 8, 8), 60)] },
    });
    push(addDays(wk, 1), {
      sport: 'running', title: w % 2 ? 'Series 6×400' : 'Rodaje suave', durationMin: w % 2 ? 38 : 35 + w, rpe: w % 2 ? 8 : 4,
      run: w % 2 ? { type: 'intervals', distanceKm: 6.2, durationSec: 2280 - w * 10, intervals: { reps: 6, distanceM: 400, restSec: 90 } } : { type: 'easy', distanceKm: 5 + w * 0.3, durationSec: Math.round((5 + w * 0.3) * (345 - w * 2)) },
    }, 8);
    push(addDays(wk, 3), {
      sport: 'gym', title: 'Tren inferior', durationMin: 58, rpe: 8,
      gym: { exercises: [ex('back_squat', sets(4, 6, 70 + p * 1.5, 8), 180), ex('romanian_deadlift', sets(3, 8, 60 + p, 7), 120), ex('bulgarian_split_squat', sets(3, 10, 10, 8)), ex('leg_curl', sets(3, 12, 30 + Math.floor(w / 2) * 2.5, 8), 60), ex('plank', [{ id: id('s'), type: 'normal', durationSec: 45 + w * 3, done: true }, { id: id('s'), type: 'normal', durationSec: 40 + w * 3, done: true }], 45)] },
    });
    if (w % 3 !== 1)
      push(addDays(wk, 5), {
        sport: 'football', title: 'Partido de liga', durationMin: 90, rpe: 8,
        football: { kind: 'match', minutes: 70 + (w % 3) * 10, goals: w % 4 === 0 ? 1 : w === 7 ? 2 : 0, assists: w % 3 === 2 ? 1 : 0, result: (['win', 'draw', 'loss'] as const)[w % 3], scoreFor: 2, scoreAgainst: w % 3, focus: [], position: 'Mediocentro' },
      }, 11);
    if (w % 2 === 0)
      push(addDays(wk, 6), { sport: 'mobility', title: 'Movilidad completa', durationMin: 20, rpe: 2, mobility: { kind: 'mobility', focus: ['Cadera', 'Espalda'] } }, 10);
    if (w === 4 || w === 8)
      push(addDays(wk, 4), { sport: 'swimming', title: 'Técnica de crol', durationMin: 40, rpe: 5, swim: { type: 'technique', stroke: 'freestyle', distanceM: 1200 + w * 50, durationSec: 2200, poolLengthM: 25 } }, 20);
    for (let d = 0; d < 7; d++) {
      const date = addDays(wk, d);
      if (date >= ref || (w + d) % 2) continue;
      recovery.push({ date, sleepHours: 6.5 + ((w + d) % 4) * 0.5, sleepQuality: 3 + ((w + d) % 3 === 0 ? 1 : 0), fatigue: 2 + (d % 3), soreness: 2 + (d === 4 ? 1 : 0), mood: 4, demo: true });
    }
  }

  // Plan de la semana actual a partir del motor del coach
  const profile = useStore.getState().profile;
  const wk = startOfWeek(ref);
  const plans: PlannedSession[] = [];
  const upper = generateOptions(requestFromProfile(profile, { sport: 'gym', focus: 'upper', goal: 'hypertrophy', minutes: 50, equipment: ['barbell', 'dumbbells', 'bench', 'cable', 'machines', 'pullup_bar'] }))[0];
  const lower = generateOptions(requestFromProfile(profile, { sport: 'gym', focus: 'lower', goal: 'strength', minutes: 50, equipment: ['barbell', 'dumbbells', 'bench', 'cable', 'machines'] }))[0];
  const run = generateOptions(requestFromProfile(profile, { sport: 'running', goal: 'endurance', minutes: 40 }))[0];
  for (let d = 0; d < 7; d++) {
    const date = addDays(wk, d);
    if (date < ref) continue;
    const pick = d === 0 || d === 4 ? upper : d === 1 ? run : d === 3 ? lower : null;
    if (d === 5) plans.push({ id: id('pl'), date, sport: 'football', title: 'Partido', minutes: 90, isMatch: true, status: 'planned' });
    else if (pick) plans.push({ id: id('pl'), date, sport: pick.plan.sport, title: pick.plan.title, minutes: pick.plan.minutes, plan: pick.plan, status: 'planned' });
  }
  return { logs, recovery, plans };
};

export const loadDemo = () => {
  const s = useStore.getState();
  const demo = buildDemo();
  s.replaceState({
    logs: [...s.logs.filter((l) => !l.id.startsWith(DEMO_PREFIX)), ...demo.logs],
    recovery: [...s.recovery, ...demo.recovery.filter((d) => !s.recovery.some((r) => r.date === d.date))].sort((a, b) => a.date.localeCompare(b.date)),
    plans: [...s.plans.filter((p) => !p.id.startsWith(DEMO_PREFIX)), ...demo.plans],
    demo: true,
  });
};

export const clearDemo = () => {
  const s = useStore.getState();
  s.replaceState({
    logs: s.logs.filter((l) => !l.id.startsWith(DEMO_PREFIX)),
    plans: s.plans.filter((p) => !p.id.startsWith(DEMO_PREFIX)),
    recovery: s.recovery.filter((r) => !r.demo),
    demo: false,
  });
};
