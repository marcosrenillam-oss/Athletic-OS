import type { MuscleId, MuscleRankId } from '@/domain/types';

/**
 * SISTEMA DE MEDICIÓN — tablas de referencia (la "memoria" de la app).
 *
 * Cada músculo se sitúa en 6 niveles según lo que RINDES, no según cuántas veces entrenas:
 *   Novato < Principiante < Intermedio < Avanzado < Experto < Élite
 * Los umbrales están por sexo y, en fuerza, relativos a tu peso corporal (levantar 79 kg no
 * significa lo mismo pesando 60 que 100 kg). En resistencia se usan ritmos y velocidades
 * equivalentes (correr a 4:00/km no es lo mismo que a 6:00/km).
 *
 * Valores orientativos basados en estándares públicos de fuerza y en marcas habituales de
 * corredores, nadadores y ciclistas aficionados. Se pueden ajustar sin tocar el resto del código.
 */

export interface Tier {
  id: Exclude<MuscleRankId, 'none'>;
  name: string;
}
export const TIERS: Tier[] = [
  { id: 'novice', name: 'Novato' },
  { id: 'beginner', name: 'Principiante' },
  { id: 'intermediate', name: 'Intermedio' },
  { id: 'advanced', name: 'Avanzado' },
  { id: 'expert', name: 'Experto' },
  { id: 'elite', name: 'Élite' },
];
const ROMAN = ['I', 'II', 'III'];

/** Umbrales para entrar en Principiante, Intermedio, Avanzado, Experto y Élite. */
export type Thresholds = [number, number, number, number, number];
type BySex = { male: Thresholds; female: Thresholds };

/** Puntuación continua 0–6: la parte entera es el nivel y la decimal el progreso dentro de él. */
export const tierScore = (v: number, t: Thresholds): number => {
  if (!(v > 0)) return 0;
  if (v < t[0]) return Math.min(0.999, v / t[0]);
  for (let i = 0; i < 4; i++) if (v < t[i + 1]) return i + 1 + (v - t[i]) / (t[i + 1] - t[i]);
  return Math.min(5.999, 5 + (v - t[4]) / Math.max(1e-9, t[4] - t[3]));
};

export const tierOf = (score: number) => {
  const i = Math.max(0, Math.min(5, Math.floor(score)));
  const frac = Math.max(0, Math.min(0.999, score - i));
  const sub = Math.min(2, Math.floor(frac * 3));
  return { tier: TIERS[i], index: i, sub: ROMAN[sub], label: `${TIERS[i].name} ${ROMAN[sub]}`, progress: frac };
};

// ───────────────────────── Fuerza (1RM estimado / peso corporal) ─────────────────────────

export type LiftStd =
  | 'bench' | 'squat' | 'deadlift' | 'ohp' | 'row' | 'pulldown' | 'curl' | 'triceps' | 'lateral' | 'fly'
  | 'legpress' | 'legext' | 'legcurl' | 'hipthrust' | 'calf' | 'shrug' | 'adductor';

export const LIFT_STANDARDS: Record<LiftStd, BySex & { name: string }> = {
  bench: { name: 'press de banca', male: [0.5, 0.75, 1.0, 1.5, 2.0], female: [0.25, 0.5, 0.75, 1.0, 1.5] },
  squat: { name: 'sentadilla', male: [0.75, 1.25, 1.5, 2.25, 2.75], female: [0.5, 0.75, 1.25, 1.5, 2.0] },
  deadlift: { name: 'peso muerto', male: [1.0, 1.5, 2.0, 2.5, 3.0], female: [0.5, 1.0, 1.25, 1.75, 2.5] },
  ohp: { name: 'press militar', male: [0.35, 0.55, 0.8, 1.05, 1.35], female: [0.2, 0.35, 0.5, 0.75, 1.0] },
  row: { name: 'remo con barra', male: [0.5, 0.75, 1.0, 1.5, 1.75], female: [0.25, 0.4, 0.65, 0.9, 1.2] },
  pulldown: { name: 'jalón al pecho', male: [0.5, 0.75, 1.0, 1.25, 1.5], female: [0.3, 0.45, 0.65, 0.85, 1.1] },
  curl: { name: 'curl con barra', male: [0.2, 0.4, 0.6, 0.85, 1.15], female: [0.1, 0.2, 0.4, 0.6, 0.85] },
  triceps: { name: 'extensión de tríceps en polea', male: [0.25, 0.5, 0.75, 1.0, 1.4], female: [0.15, 0.3, 0.5, 0.7, 1.0] },
  lateral: { name: 'elevación lateral (por mancuerna)', male: [0.05, 0.1, 0.2, 0.3, 0.4], female: [0.025, 0.06, 0.12, 0.18, 0.25] },
  fly: { name: 'contractor de pecho', male: [0.25, 0.5, 0.75, 1.1, 1.5], female: [0.12, 0.3, 0.5, 0.75, 1.0] },
  legpress: { name: 'prensa de piernas', male: [1.0, 2.0, 2.75, 3.75, 4.75], female: [0.75, 1.5, 2.25, 3.0, 4.0] },
  legext: { name: 'extensión de cuádriceps', male: [0.5, 0.75, 1.25, 1.75, 2.5], female: [0.25, 0.5, 0.75, 1.25, 1.75] },
  legcurl: { name: 'curl femoral', male: [0.4, 0.6, 0.85, 1.15, 1.5], female: [0.25, 0.4, 0.6, 0.85, 1.1] },
  hipthrust: { name: 'hip thrust', male: [0.5, 1.0, 1.5, 2.25, 3.0], female: [0.5, 1.0, 1.5, 2.0, 2.75] },
  calf: { name: 'elevación de gemelos', male: [0.5, 1.0, 1.5, 2.25, 3.0], female: [0.25, 0.6, 1.0, 1.5, 2.0] },
  shrug: { name: 'encogimientos', male: [0.5, 0.9, 1.3, 1.8, 2.3], female: [0.3, 0.55, 0.85, 1.2, 1.6] },
  adductor: { name: 'máquina de aductores', male: [0.5, 0.9, 1.3, 1.8, 2.4], female: [0.4, 0.75, 1.1, 1.5, 2.0] },
};

// ───────────────────────── Peso corporal (repeticiones o segundos) ─────────────────────────

export type BodyStd = 'pullup' | 'pushup' | 'dips' | 'invrow' | 'hlr' | 'plank' | 'pistol' | 'nordic' | 'muscleup' | 'hspu' | 'lsit';
export const BODY_STANDARDS: Record<BodyStd, BySex & { name: string; unit: 'reps' | 's' }> = {
  pullup: { name: 'dominadas', unit: 'reps', male: [1, 5, 10, 18, 25], female: [1, 2, 5, 10, 16] },
  pushup: { name: 'flexiones', unit: 'reps', male: [5, 15, 30, 45, 65], female: [2, 8, 18, 30, 45] },
  dips: { name: 'fondos', unit: 'reps', male: [2, 8, 15, 25, 35], female: [1, 3, 8, 14, 22] },
  invrow: { name: 'remo invertido', unit: 'reps', male: [5, 10, 15, 22, 30], female: [2, 6, 10, 16, 22] },
  hlr: { name: 'elevaciones de piernas colgado', unit: 'reps', male: [1, 5, 10, 15, 22], female: [1, 4, 8, 12, 18] },
  plank: { name: 'plancha', unit: 's', male: [30, 60, 90, 150, 240], female: [30, 60, 90, 150, 240] },
  pistol: { name: 'sentadilla a una pierna', unit: 'reps', male: [1, 3, 6, 10, 15], female: [1, 2, 5, 8, 12] },
  nordic: { name: 'curl nórdico', unit: 'reps', male: [1, 3, 5, 8, 12], female: [1, 2, 4, 6, 10] },
  muscleup: { name: 'muscle-up', unit: 'reps', male: [0.3, 0.6, 1, 4, 10], female: [0.3, 0.5, 0.8, 2, 6] },
  hspu: { name: 'flexiones en pino', unit: 'reps', male: [0.5, 1, 3, 8, 15], female: [0.3, 0.6, 1, 4, 8] },
  lsit: { name: 'L-sit', unit: 's', male: [3, 8, 15, 25, 40], female: [3, 8, 15, 25, 40] },
};

/**
 * Cada ejercicio se compara con su estándar de referencia.
 *  - Lastre (kg): f = cuánto se mueve respecto al ejercicio de referencia (p. ej. una mancuerna
 *    de press ≈ 0,4 de la barra). Equivalente = 1RM / f.
 *  - Peso corporal: f multiplica las repeticiones (una variante más difícil vale más).
 * En mancuernas y kettlebells se registra el peso de CADA una.
 */
export const EXERCISE_STANDARDS: Record<string, { lift: LiftStd; f: number } | { body: BodyStd; f: number }> = {
  bench_press: { lift: 'bench', f: 1 }, smith_bench: { lift: 'bench', f: 1 }, incline_bench_press: { lift: 'bench', f: 0.82 },
  db_bench_press: { lift: 'bench', f: 0.4 }, incline_db_press: { lift: 'bench', f: 0.34 }, machine_chest_press: { lift: 'bench', f: 0.95 },
  incline_machine_press: { lift: 'bench', f: 0.85 }, close_grip_bench: { lift: 'bench', f: 0.88 }, db_floor_press: { lift: 'bench', f: 0.36 },
  pec_deck: { lift: 'fly', f: 1 }, cable_fly: { lift: 'fly', f: 0.5 }, db_fly: { lift: 'fly', f: 0.3 },
  ohp: { lift: 'ohp', f: 1 }, db_shoulder_press: { lift: 'ohp', f: 0.38 }, machine_shoulder_press: { lift: 'ohp', f: 1 },
  arnold_press: { lift: 'ohp', f: 0.34 }, landmine_press: { lift: 'ohp', f: 0.9 }, kb_press: { lift: 'ohp', f: 0.36 },
  lateral_raise: { lift: 'lateral', f: 1 }, cable_lateral_raise: { lift: 'lateral', f: 0.8 }, rear_delt_fly: { lift: 'lateral', f: 0.9 },
  front_raise: { lift: 'lateral', f: 1.1 }, upright_row: { lift: 'row', f: 0.6 },
  barbell_row: { lift: 'row', f: 1 }, t_bar_row: { lift: 'row', f: 1 }, seated_cable_row: { lift: 'row', f: 1 }, wide_cable_row: { lift: 'row', f: 0.95 },
  chest_supported_row: { lift: 'row', f: 0.85 }, db_row: { lift: 'row', f: 0.45 }, single_arm_cable_row: { lift: 'row', f: 0.45 }, kb_row: { lift: 'row', f: 0.45 },
  lat_pulldown: { lift: 'pulldown', f: 1 }, close_grip_pulldown: { lift: 'pulldown', f: 1 }, straight_arm_pulldown: { lift: 'pulldown', f: 0.45 },
  barbell_curl: { lift: 'curl', f: 1 }, cable_curl: { lift: 'curl', f: 0.9 }, preacher_curl: { lift: 'curl', f: 0.85 }, db_curl: { lift: 'curl', f: 0.45 },
  hammer_curl: { lift: 'curl', f: 0.5 }, incline_db_curl: { lift: 'curl', f: 0.4 }, rope_hammer_curl: { lift: 'curl', f: 0.9 },
  triceps_pushdown: { lift: 'triceps', f: 1 }, rope_pushdown: { lift: 'triceps', f: 0.85 }, skull_crusher: { lift: 'triceps', f: 0.8 },
  overhead_db_extension: { lift: 'triceps', f: 0.6 }, cable_overhead_extension: { lift: 'triceps', f: 0.85 }, db_kickback: { lift: 'triceps', f: 0.25 },
  back_squat: { lift: 'squat', f: 1 }, smith_squat: { lift: 'squat', f: 1 }, front_squat: { lift: 'squat', f: 0.82 }, hack_squat: { lift: 'squat', f: 1.2 },
  goblet_squat: { lift: 'squat', f: 0.4 }, leg_press: { lift: 'legpress', f: 1 }, leg_extension: { lift: 'legext', f: 1 },
  deadlift: { lift: 'deadlift', f: 1 }, sumo_deadlift: { lift: 'deadlift', f: 1 }, trap_bar_deadlift: { lift: 'deadlift', f: 1.05 }, rack_pull: { lift: 'deadlift', f: 1.15 },
  romanian_deadlift: { lift: 'deadlift', f: 0.75 }, db_rdl: { lift: 'deadlift', f: 0.33 }, good_morning: { lift: 'deadlift', f: 0.45 }, kb_deadlift: { lift: 'deadlift', f: 0.4 },
  hip_thrust: { lift: 'hipthrust', f: 1 }, db_hip_thrust: { lift: 'hipthrust', f: 0.5 },
  leg_curl: { lift: 'legcurl', f: 1 }, seated_leg_curl: { lift: 'legcurl', f: 1 },
  standing_calf_raise: { lift: 'calf', f: 1 }, seated_calf_raise: { lift: 'calf', f: 0.6 }, leg_press_calf: { lift: 'calf', f: 1.3 },
  shrug: { lift: 'shrug', f: 1 }, adductor_machine: { lift: 'adductor', f: 1 },
  pullup: { body: 'pullup', f: 1 }, chinup: { body: 'pullup', f: 0.87 }, archer_pullup: { body: 'pullup', f: 2.5 },
  pushup: { body: 'pushup', f: 1 }, diamond_pushup: { body: 'pushup', f: 1.5 }, decline_pushup: { body: 'pushup', f: 1.25 },
  archer_pushup: { body: 'pushup', f: 2.8 }, incline_pushup: { body: 'pushup', f: 0.6 }, knee_pushup: { body: 'pushup', f: 0.5 },
  trx_pushup: { body: 'pushup', f: 1.1 }, pseudo_planche_pushup: { body: 'pushup', f: 2.2 },
  dips: { body: 'dips', f: 1 }, bench_dips: { body: 'dips', f: 0.45 }, inverted_row: { body: 'invrow', f: 1 },
  hanging_leg_raise: { body: 'hlr', f: 1 }, hanging_knee_raise: { body: 'hlr', f: 0.55 }, plank: { body: 'plank', f: 1 }, l_sit: { body: 'lsit', f: 1 },
  pistol_squat: { body: 'pistol', f: 1 }, nordic_curl: { body: 'nordic', f: 1 }, muscle_up: { body: 'muscleup', f: 1 }, handstand_pushup: { body: 'hspu', f: 1 },
};

/** Ejercicio recomendado para medir cada músculo (si todavía no tiene nivel). */
export const TEST_EXERCISE: Record<MuscleId, { gym: string; home: string }> = {
  chest: { gym: 'bench_press', home: 'pushup' },
  delts_front: { gym: 'ohp', home: 'pike_pushup' },
  delts_side: { gym: 'lateral_raise', home: 'pike_pushup' },
  delts_rear: { gym: 'rear_delt_fly', home: 'inverted_row' },
  biceps: { gym: 'barbell_curl', home: 'chinup' },
  triceps: { gym: 'triceps_pushdown', home: 'dips' },
  forearms: { gym: 'hammer_curl', home: 'pullup' },
  abs: { gym: 'hanging_leg_raise', home: 'plank' },
  obliques: { gym: 'hanging_leg_raise', home: 'plank' },
  traps: { gym: 'shrug', home: 'pullup' },
  lats: { gym: 'lat_pulldown', home: 'pullup' },
  upper_back: { gym: 'barbell_row', home: 'inverted_row' },
  lower_back: { gym: 'deadlift', home: 'nordic_curl' },
  glutes: { gym: 'hip_thrust', home: 'pistol_squat' },
  quads: { gym: 'back_squat', home: 'pistol_squat' },
  hamstrings: { gym: 'romanian_deadlift', home: 'nordic_curl' },
  adductors: { gym: 'adductor_machine', home: 'pistol_squat' },
  calves: { gym: 'standing_calf_raise', home: 'pistol_squat' },
};

// ───────────────────────── Resistencia ─────────────────────────

/** Running: velocidad (km/h) equivalente en 5 km. Tiempos de referencia: 35, 30, 25, 21 y 17:30 min (hombres). */
export const RUN_5K_SPEED: BySex = {
  male: [5 / (35 / 60), 5 / (30 / 60), 5 / (25 / 60), 5 / (21 / 60), 5 / (17.5 / 60)],
  female: [5 / (40 / 60), 5 / (34 / 60), 5 / (29 / 60), 5 / (24.5 / 60), 5 / (20.5 / 60)],
};
/** Natación: velocidad (m/s) equivalente en 400 m libre. Ritmos de referencia: 3:00, 2:30, 2:00, 1:40 y 1:22 /100 m. */
export const SWIM_400_SPEED: BySex = {
  male: [100 / 180, 100 / 150, 100 / 120, 100 / 100, 100 / 82],
  female: [100 / 195, 100 / 165, 100 / 132, 100 / 110, 100 / 90],
};
/** Factor de cada estilo respecto al crol (la braza es más lenta a igual nivel). */
export const STROKE_FACTOR: Record<string, number> = { freestyle: 1, backstroke: 1.1, breaststroke: 1.2, butterfly: 1.1, mixed: 1.1 };
/** Ciclismo: velocidad media (km/h) en salidas de 20 min o más. */
export const BIKE_SPEED: BySex = { male: [18, 22, 26, 30, 34], female: [16, 20, 23, 27, 30] };
/** Fútbol: minutos de juego por semana (no mide rendimiento, por eso su nivel tiene tope en Avanzado). */
export const FOOTBALL_MIN_WEEK: BySex = { male: [30, 60, 120, 180, 270], female: [30, 60, 120, 180, 270] };

export const ENDURANCE_MUSCLES: Record<'running' | 'swimming' | 'cycling' | 'football', { primary: MuscleId[]; secondary: MuscleId[] }> = {
  running: { primary: ['quads', 'hamstrings', 'glutes', 'calves'], secondary: ['adductors', 'abs'] },
  swimming: { primary: ['lats', 'delts_front', 'delts_side', 'delts_rear', 'upper_back', 'triceps'], secondary: ['chest', 'abs', 'obliques'] },
  cycling: { primary: ['quads', 'glutes', 'calves'], secondary: ['hamstrings'] },
  football: { primary: ['quads', 'hamstrings', 'adductors', 'calves', 'glutes'], secondary: [] },
};
