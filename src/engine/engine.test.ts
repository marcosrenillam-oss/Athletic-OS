import { describe, expect, it } from 'vitest';
import type { ExerciseEntry, SetEntry, WorkoutLog } from '@/domain/types';
import { checkValidity } from './validity';
import { computeXp, levelFromXp, computeRank, xpToNext } from './xp';
import { computeRecords, prEvents } from './records';
import { suggestNext, parseRange } from './progression';
import { generateOptions } from './generator';
import { parseIntent, planWeek, planMonth } from './planner';
import { substitutes } from './substitutions';
import { streak } from './stats';
import { EXERCISES } from '@/data/exercises';
import { getExercise } from './exerciseLookup';

let n = 0;
const set = (reps: number, weightKg = 0, extra: Partial<SetEntry> = {}): SetEntry => ({ id: `s${n++}`, type: 'normal', reps, weightKg, done: true, ...extra });
const entry = (exerciseId: string, sets: SetEntry[]): ExerciseEntry => ({ id: `e${n++}`, exerciseId, restSec: 90, sets });
const gym = (date: string, exercises: ExerciseEntry[], extra: Partial<WorkoutLog> = {}): WorkoutLog => ({
  id: `l${n++}`, sport: 'gym', title: 'Test', date, startedAt: `${date}T10:00:00.000Z`, durationMin: 60, rpe: 7, gym: { exercises }, ...extra,
});

describe('catálogo', () => {
  it('no tiene ids duplicados y las referencias existen', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of EXERCISES) {
      for (const ref of [e.easier, e.harder, e.homeAlt]) if (ref) expect(getExercise(ref), `${e.id} → ${ref}`).toBeDefined();
      expect(e.primary.length).toBeGreaterThan(0);
      expect(e.technique.length).toBeGreaterThan(0);
    }
  });
});

describe('validez y XP', () => {
  it('rechaza sesiones vacías', () => {
    const empty = gym('2026-11-02', [entry('bench_press', [{ id: 'x', type: 'normal', done: false }])]);
    expect(checkValidity(empty).valid).toBe(false);
    expect(computeXp([empty]).total).toBe(0);
  });

  it('las series de calentamiento no cuentan', () => {
    const warm = gym('2026-11-02', [entry('bench_press', [set(10, 20, { type: 'warmup' }), set(10, 20, { type: 'warmup' }), set(10, 20, { type: 'warmup' })])]);
    expect(checkValidity(warm).valid).toBe(false);
  });

  it('otorga XP a una sesión real y aplica tope diario', () => {
    const real = gym('2026-11-02', [entry('bench_press', [set(8, 60), set(8, 60), set(8, 60)])]);
    const xp = computeXp([real]);
    expect(xp.total).toBeGreaterThan(50);
    const spam = Array.from({ length: 10 }, () => gym('2026-11-03', [entry('bench_press', [set(8, 60), set(8, 60), set(8, 60)])], { durationMin: 120 }));
    const day = computeXp(spam).breakdown.filter((b) => b.date === '2026-11-03').reduce((s, b) => s + b.total, 0);
    expect(day).toBeLessThanOrEqual(500);
  });

  it('rechaza ritmos de carrera imposibles', () => {
    const fake: WorkoutLog = { id: 'r', sport: 'running', title: 'x', date: '2026-11-02', startedAt: '2026-11-02T10:00:00Z', durationMin: 10, run: { type: 'easy', distanceKm: 20, durationSec: 600 } };
    expect(checkValidity(fake).valid).toBe(false);
  });

  it('curva de niveles coherente', () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(xpToNext(1)).level).toBe(2);
    expect(levelFromXp(1800).level).toBe(10);
  });

  it('el rango exige constancia además de nivel', () => {
    expect(computeRank(30, 2, 10).rank.id).toBe('rookie');
    expect(computeRank(30, 12, 10).rank.id).toBe('advanced');
  });
});

describe('récords', () => {
  it('detecta mejoras y distingue la marca base', () => {
    const a = gym('2026-11-01', [entry('back_squat', [set(5, 80), set(5, 80), set(5, 80)])]);
    const b = gym('2026-11-05', [entry('back_squat', [set(5, 85), set(5, 85), set(5, 85)])]);
    const c = gym('2026-11-09', [entry('back_squat', [set(5, 82), set(5, 82), set(5, 82)])]);
    const r = computeRecords([c, b, a]);
    expect(r.best['ex:back_squat:weight'].value).toBe(85);
    expect(r.best['ex:back_squat:weight'].previous).toBe(80);
    const prs = prEvents(r).filter((e) => e.key === 'ex:back_squat:weight');
    expect(prs).toHaveLength(1);
    expect(prs[0].date).toBe('2026-11-05');
  });

  it('ritmo de carrera: menor es mejor', () => {
    const run = (id: string, date: string, km: number, sec: number): WorkoutLog => ({ id, sport: 'running', title: 'r', date, startedAt: `${date}T08:00:00Z`, durationMin: Math.round(sec / 60), run: { type: 'easy', distanceKm: km, durationSec: sec } });
    const r = computeRecords([run('a', '2026-10-01', 5, 1650), run('b', '2026-10-08', 5.2, 1600)]);
    expect(r.best['run:pace_5'].logId).toBe('b');
  });
});

describe('progresión de cargas', () => {
  it('sube carga al completar el rango con RPE controlado', () => {
    const l = gym('2026-11-01', [entry('bench_press', [set(12, 60, { rpe: 8 }), set(12, 60, { rpe: 8 }), set(12, 60, { rpe: 8 })])]);
    const s = suggestNext([l], 'bench_press', '8-12');
    expect(s.kind).toBe('increase');
    expect(s.weightKg).toBeGreaterThan(60);
  });
  it('propone descarga tras dos fallos', () => {
    const l1 = gym('2026-11-01', [entry('bench_press', [set(6, 80), set(5, 80), set(5, 80)])]);
    const l2 = gym('2026-11-04', [entry('bench_press', [set(6, 80), set(5, 80), set(4, 80)])]);
    expect(suggestNext([l1, l2], 'bench_press', '8-12').kind).toBe('deload');
  });
  it('parsea rangos', () => {
    expect(parseRange('8-12')).toEqual([8, 12]);
    expect(parseRange('10 /lado')).toEqual([10, 10]);
  });
});

describe('Smart Coach', () => {
  const base = { goal: 'hypertrophy' as const, level: 'intermediate' as const, focus: 'full' as const, avoid: [], disliked: [] };

  it('respeta el material disponible', () => {
    const opts = generateOptions({ ...base, sport: 'home', minutes: 25, equipment: ['none'] });
    expect(opts.length).toBeGreaterThan(0);
    for (const o of opts)
      for (const t of o.plan.exercises) expect(getExercise(t.exerciseId)!.equipment.every((e) => e === 'none' || e === 'mat')).toBe(true);
  });

  it('ajusta la duración al tiempo pedido', () => {
    for (const minutes of [15, 30, 60]) {
      const o = generateOptions({ ...base, sport: 'gym', minutes, equipment: ['barbell', 'dumbbells', 'bench', 'cable', 'machines', 'pullup_bar'] })[0];
      expect(o.plan.minutes).toBeLessThanOrEqual(minutes * 1.25);
      expect(o.plan.minutes).toBeGreaterThanOrEqual(minutes * 0.5);
    }
  });

  it('evita zonas indicadas y ejercicios descartados', () => {
    const o = generateOptions({ ...base, sport: 'gym', minutes: 45, equipment: ['barbell', 'dumbbells', 'bench'], avoid: ['lower_back'], disliked: ['bench_press'] });
    for (const opt of o)
      for (const t of opt.plan.exercises) {
        expect(t.exerciseId).not.toBe('bench_press');
        expect(getExercise(t.exerciseId)!.primary).not.toContain('lower_back');
      }
  });

  it('interpreta peticiones en lenguaje natural', () => {
    const p = parseIntent('Quiero entrenar en casa durante 25 minutos sin material');
    expect(p.minutes).toBe(25);
    expect(p.equipment).toEqual(['none']);
    expect(p.sport).toBe('home');
    const w = parseIntent('Quiero combinar gimnasio, fútbol y running');
    expect(w.kind).toBe('week');
    expect(w.sports).toEqual(expect.arrayContaining(['gym', 'football', 'running']));
    expect(parseIntent('Quiero una planificación de cuatro días').daysPerWeek).toBe(4);
  });

  it('planifica la semana y el mes', () => {
    const week = planWeek({ days: [0, 1, 3, 5], sports: ['gym'], goal: 'hypertrophy', minutes: 45, equipment: ['dumbbells'], level: 'intermediate', avoid: [], disliked: [] });
    expect(week).toHaveLength(4);
    expect(week.every((s) => s.plan)).toBe(true);
    const month = planMonth({ days: [0, 2, 4], sports: ['gym', 'running'], goal: 'strength', minutes: 45, equipment: ['dumbbells'], level: 'intermediate', avoid: [], disliked: [] });
    expect(month).toHaveLength(4);
    expect(month[3].slots.every((s) => !s.plan || s.plan.intensity === 'low')).toBe(true);
  });

  it('encuentra sustituciones del mismo patrón', () => {
    const subs = substitutes('bench_press', { equipment: ['none'] });
    expect(subs.length).toBeGreaterThan(0);
    expect(subs.every((s) => s.pattern === 'push_horizontal' || s.primary.includes('chest'))).toBe(true);
  });
});

describe('rachas', () => {
  it('cuenta días consecutivos', () => {
    const logs = ['2026-11-01', '2026-11-02', '2026-11-03'].map((d) => gym(d, [entry('pushup', [set(10), set(10), set(10)])]));
    expect(streak(logs, '2026-11-03').days).toBe(3);
    expect(streak(logs, '2026-11-04').days).toBe(3);
    expect(streak(logs, '2026-11-05').days).toBe(0);
  });
});

describe('ampliaciones', () => {
  it('siete rangos con requisitos crecientes', async () => {
    const { RANKS } = await import('./xp');
    expect(RANKS.map((r) => r.name)).toEqual(['Principiante', 'Intermedio', 'Avanzado', 'Experto', 'Élite', 'Top', 'Leyenda']);
    for (let i = 1; i < RANKS.length; i++) {
      expect(RANKS[i].minLevel).toBeGreaterThan(RANKS[i - 1].minLevel);
      expect(RANKS[i].minActiveWeeks).toBeGreaterThan(RANKS[i - 1].minActiveWeeks);
    }
    expect(computeRank(40, 22, 12).rank.id).toBe('expert');
    expect(computeRank(120, 110, 70).rank.id).toBe('legend');
  });

  it('retos: progreso dentro del plazo y fecha de logro', async () => {
    const { challengeProgress } = await import('./challenges');
    const { challengeById } = await import('@/data/challenges');
    const def = challengeById('week4')!;
    const logs = ['2026-11-02', '2026-11-03', '2026-11-05', '2026-11-07', '2026-11-12'].map((d) => gym(d, [entry('pushup', [set(10), set(10), set(10)])]));
    const pr = challengeProgress(def, '2026-11-02', logs, '2026-11-20');
    expect(pr.status).toBe('completed');
    expect(pr.completedOn).toBe('2026-11-07');
    const late = challengeProgress(def, '2026-11-10', logs, '2026-11-20');
    expect(late.status).toBe('expired');
    expect(late.current).toBe(1);
  });

  it('conversión de unidades kg/lb', async () => {
    const f = await import('@/utils/format');
    f.setWeightUnit('lb');
    expect(f.toUserWeight(100)).toBe(220.5);
    expect(f.fromUserWeight(220.5)).toBeCloseTo(100, 0);
    expect(f.fmtW(100)).toContain('lb');
    f.setWeightUnit('kg');
    expect(f.fmtW(100)).toContain('kg');
  });

  it('el catálogo ampliado supera los 220 ejercicios sin duplicados', () => {
    expect(EXERCISES.length).toBeGreaterThan(220);
  });
});

describe('comunidad sin servidor', () => {
  it('el código de atleta se codifica, se valida y descarta datos peligrosos', async () => {
    const { decodeSnapshot, encodeSnapshot } = await import('@/features/social/athleteCode');
    const snap = { v: 1 as const, id: 'user_x', n: 'Lucía Ñ', av: { body: 'female' as const, hair: 'long' as const, skin: '#eec1a0', accent: '#3d7bff', hairColor: '#4a2f1d' }, lv: 12, rk: 'intermediate', xp: 2300, st: 4, sw: 3, pr: 9, w: [{ s: 3, m: 150 }], sp: ['gym'], ch: [{ id: 'week4', j: '2026-11-30', c: 2, t: 4 }], at: '2026-12-01' };
    const back = decodeSnapshot(encodeSnapshot(snap));
    expect(back.n).toBe('Lucía Ñ');
    expect(back.ch[0].id).toBe('week4');
    const evil = btoa(JSON.stringify({ v: 1, id: 'z', n: '<img src=x onerror=alert(1)>'.repeat(5), lv: 1e12, rk: 'hacker', av: { skin: 'url(javascript:1)' }, ch: [{ id: 'inventado', c: 1, t: 1 }] }));
    const safe = decodeSnapshot(evil);
    expect(safe.n.length).toBeLessThanOrEqual(40);
    expect(safe.lv).toBeLessThanOrEqual(999);
    expect(safe.rk).toBe('rookie');
    expect(safe.av.skin).toBe('#eec1a0');
    expect(safe.ch).toHaveLength(0);
    expect(() => decodeSnapshot('no-es-un-codigo')).toThrow();
  });
});

describe('músculos con todos los deportes', () => {
  it('running y fútbol suman trabajo a las piernas y el estado se valora', async () => {
    const { computeMuscleStatus, logMuscleLoad } = await import('./muscles');
    const run = (date: string): WorkoutLog => ({ id: `r${n++}`, sport: 'running', title: 'Rodaje', date, startedAt: `${date}T08:00:00.000Z`, durationMin: 45, rpe: 6, run: { type: 'easy', distanceKm: 8, durationSec: 2700 } });
    const foot = (date: string): WorkoutLog => ({ id: `f${n++}`, sport: 'football', title: 'Partido', date, startedAt: `${date}T18:00:00.000Z`, durationMin: 90, rpe: 8, football: { kind: 'match', minutes: 90, goals: 0, assists: 0, focus: [] } });
    expect(logMuscleLoad(run('2026-11-02')).calves).toBeGreaterThan(0);
    expect(logMuscleLoad(run('2026-11-02')).chest).toBeUndefined();
    const logs: WorkoutLog[] = [];
    for (let w = 0; w < 4; w++) {
      const d = (x: number) => `2026-11-${String(2 + w * 7 + x).padStart(2, '0')}`;
      logs.push(run(d(0)), run(d(2)), foot(d(4)));
    }
    const st = computeMuscleStatus(logs, '2026-11-29');
    expect(st.quads.weeklyAvg).toBeGreaterThan(0);
    expect(st.quads.bySport.football).toBeGreaterThan(0);
    expect(['ok', 'good']).toContain(st.calves.state);
    expect(st.chest.state).toBe('none');
    expect(st.quads.score).toBeGreaterThan(st.chest.score);
  });

  it('sin entrenamientos no hay trabajo', async () => {
    const { computeMuscleStatus } = await import('./muscles');
    const st = computeMuscleStatus([], '2026-11-29');
    expect(st.quads.state).toBe('none');
  });
});

describe('sistema de medición de niveles', () => {
  const prof = (sex: 'male' | 'female', weightKg?: number) => ({ id: 'u', name: 'X', sex, weightKg, avatar: { body: sex, hair: 'short', skin: '#000', accent: '#000' }, level: 'beginner', experienceYears: 0, goals: [], sports: [], availableDays: [], sessionMinutes: 45, equipment: [], place: 'gym', dislikedExercises: [], avoidMuscles: [], limitationsNote: '', createdAt: '' }) as never;
  const run = (km: number, min: number): WorkoutLog => ({ id: `r${n++}`, sport: 'running', title: 'R', date: '2026-11-20', startedAt: '2026-11-20T08:00:00.000Z', durationMin: min, run: { type: 'race', distanceKm: km, durationSec: min * 60 } });

  it('el ritmo cuenta: no es lo mismo 4:00 que 6:00 el km', async () => {
    const { computeMuscleLevels } = await import('./levels');
    const fast = computeMuscleLevels([run(5, 20)], prof('male', 75), [], '2026-11-29').muscles.quads;
    const slow = computeMuscleLevels([run(5, 30)], prof('male', 75), [], '2026-11-29').muscles.quads;
    expect(fast.rank).toBe('expert');
    expect(slow.rank).toBe('intermediate');
    expect(fast.endurance?.next).toMatch(/Élite/);
    expect(computeMuscleLevels([run(5, 30)], prof('male', 75), [], '2026-11-29').muscles.chest.rank).toBe('none');
    // Secundario (abdomen): un nivel menos y su objetivo apunta a su propio siguiente nivel
    const abs = computeMuscleLevels([run(5, 30)], prof('male', 75), [], '2026-11-29').muscles.abs;
    expect(abs.rank).toBe('beginner');
    expect(abs.best?.next).toMatch(/^Intermedio: 5 km en 25:00/);
  });

  it('la fuerza es relativa al peso corporal y al sexo', async () => {
    const { computeMuscleLevels } = await import('./levels');
    const bench = gym('2026-11-25', [entry('bench_press', [set(5, 79), set(5, 79), set(5, 79)])]);
    const light = computeMuscleLevels([bench], prof('male', 60), [], '2026-11-29').muscles.chest;
    const heavy = computeMuscleLevels([bench], prof('male', 100), [], '2026-11-29').muscles.chest;
    const woman = computeMuscleLevels([bench], prof('female', 60), [], '2026-11-29').muscles.chest;
    expect(light.score!).toBeGreaterThan(heavy.score!);
    expect(light.rank).toBe('expert');
    expect(heavy.rank).toBe('intermediate');
    expect(woman.rank).toBe('elite');
    // los secundarios reciben algo menos
    expect(computeMuscleLevels([bench], prof('male', 60), [], '2026-11-29').muscles.triceps.score!).toBeLessThan(light.score!);
  });

  it('las repeticiones con el propio peso también miden', async () => {
    const { computeMuscleLevels } = await import('./levels');
    const pu = gym('2026-11-25', [entry('pullup', [set(12), set(10), set(8)])]);
    expect(computeMuscleLevels([pu], prof('male', 75), [], '2026-11-29').muscles.lats.rank).toBe('advanced');
  });
});
