/**
 * Modelo de datos de ATHLETIC OS.
 * Solo se persisten hechos introducidos por el usuario; todo lo demás
 * (XP, récords, estadísticas, niveles) se deriva en src/engine.
 */

export type ISODate = string; // YYYY-MM-DD
export type ISODateTime = string; // ISO 8601

// ───────────────────────── Catálogos ─────────────────────────

export type SportId =
  | 'gym'
  | 'home'
  | 'football'
  | 'running'
  | 'swimming'
  | 'calisthenics'
  | 'cycling'
  | 'mobility'
  | 'recovery'
  | 'other';

export type MuscleId =
  | 'chest'
  | 'delts_front'
  | 'delts_side'
  | 'delts_rear'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'traps'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves';

export type EquipmentId =
  | 'none'
  | 'dumbbells'
  | 'barbell'
  | 'kettlebell'
  | 'bands'
  | 'bench'
  | 'pullup_bar'
  | 'machines'
  | 'cable'
  | 'box'
  | 'mat'
  | 'jump_rope'
  | 'trx'
  | 'dip_station'
  | 'cones'
  | 'ball';

export type GoalId =
  | 'strength'
  | 'hypertrophy'
  | 'endurance'
  | 'cardio'
  | 'core'
  | 'mobility'
  | 'conditioning'
  | 'speed'
  | 'power'
  | 'fat_loss'
  | 'health';

/** Patrón de movimiento: base de las sustituciones entre ejercicios. */
export type MovementPattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'push_horizontal'
  | 'push_vertical'
  | 'pull_horizontal'
  | 'pull_vertical'
  | 'elbow_flexion'
  | 'elbow_extension'
  | 'shoulder_raise'
  | 'core_anti_extension'
  | 'core_rotation'
  | 'core_flexion'
  | 'hip_extension'
  | 'knee_flexion'
  | 'knee_extension'
  | 'hip_adduction'
  | 'calf'
  | 'carry'
  | 'plyometric'
  | 'sprint'
  | 'agility'
  | 'cardio'
  | 'mobility'
  | 'stretch';

export type Difficulty = 1 | 2 | 3;

/** Cómo se registra un ejercicio. */
export type MetricType = 'weight_reps' | 'reps' | 'time' | 'distance';

export interface Exercise {
  id: string;
  name: string;
  description: string;
  technique: string[];
  primary: MuscleId[];
  secondary: MuscleId[];
  difficulty: Difficulty;
  equipment: EquipmentId[]; // todo lo necesario; ['none'] = sin material
  goals: GoalId[];
  sports: SportId[];
  pattern: MovementPattern;
  metric: MetricType;
  /** Prescripción orientativa por defecto. */
  rec: { sets: number; reps: string; restSec: number };
  mistakes: string[];
  easier?: string; // id de variante más fácil
  harder?: string; // id de variante más difícil
  homeAlt?: string; // id de alternativa en casa
  /** Ejercicio unilateral o que carga mucho la zona lumbar, etc. */
  tags?: string[];
  custom?: boolean;
}

// ───────────────────────── Usuario ─────────────────────────

export type Sex = 'female' | 'male' | 'unspecified';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingPlace = 'gym' | 'home' | 'outdoor' | 'mixed';

export interface AvatarConfig {
  body: 'female' | 'male';
  hair: 'short' | 'long' | 'bun' | 'buzz' | 'curly';
  skin: string; // color hex
  accent: string; // color hex del marco
  hairColor?: string;
  photo?: string; // data URL redimensionada (solo en el dispositivo)
}

export interface UserProfile {
  id: string;
  name: string;
  sex: Sex;
  avatar: AvatarConfig;
  birthYear?: number;
  heightCm?: number;
  weightKg?: number;
  level: ExperienceLevel;
  experienceYears: number;
  goals: GoalId[];
  sports: SportId[];
  availableDays: number[]; // 0 = lunes … 6 = domingo
  sessionMinutes: number;
  equipment: EquipmentId[];
  place: TrainingPlace;
  dislikedExercises: string[];
  avoidMuscles: MuscleId[]; // zonas que el usuario indica evitar o cuidar
  limitationsNote: string;
  createdAt: ISODateTime;
}

export type HomeWidgetId =
  | 'level'
  | 'stats'
  | 'today'
  | 'week'
  | 'streak'
  | 'load'
  | 'sports'
  | 'records'
  | 'goals'
  | 'coach';

export interface Settings {
  theme: 'dark' | 'light' | 'system';
  homeWidgets: { id: HomeWidgetId; visible: boolean }[];
  rankColors: Record<MuscleRankId, string>;
  defaultRestSec: number;
  weightUnit: 'kg' | 'lb';
  haptics: boolean;
  profilePublic: boolean; // preparado para comunidad
}

/** Nivel de cada músculo según el sistema de medición (fuerza, resistencia y foto). */
export type MuscleRankId = 'none' | 'novice' | 'beginner' | 'intermediate' | 'advanced' | 'expert' | 'elite';

export type BodyTypeId = 'v_shape' | 'inverted_triangle' | 'rectangle' | 'triangle' | 'oval' | 'hourglass';

/** Proporciones medidas en una foto frontal, relativas a la altura (anchuras de silueta). */
export interface PhysiqueRatios {
  shoulders: number;
  waist: number;
  hips: number;
  arm: number;
  forearm: number;
  thigh: number;
  calf: number;
  armL: number;
  armR: number;
  thighL: number;
  thighR: number;
  calfL: number;
  calfR: number;
  shoulderTilt: number; // grados
  hipTilt: number;
}

/** Análisis corporal por foto. Se calcula en el propio móvil y se guarda solo aquí. */
export interface BodyScan {
  id: string;
  date: ISODate;
  sex: 'male' | 'female';
  heightCm?: number;
  ratios: PhysiqueRatios;
  reliable: Partial<Record<keyof PhysiqueRatios, boolean>>;
  bodyType: BodyTypeId;
  scores: Partial<Record<MuscleId, number>>; // 0–6 en la escala de niveles
  warnings: string[];
  thumb?: string; // miniatura opcional (solo en el dispositivo)
}

// ───────────────────────── Registro de entrenamiento ─────────────────────────

export type SetType = 'warmup' | 'normal' | 'drop' | 'failure';

export interface SetEntry {
  id: string;
  type: SetType;
  reps?: number;
  weightKg?: number;
  durationSec?: number;
  distanceM?: number;
  rpe?: number; // 1–10
  done: boolean;
}

export interface ExerciseEntry {
  id: string;
  exerciseId: string;
  supersetGroup?: string; // mismo valor = superserie
  restSec: number;
  notes?: string;
  sets: SetEntry[];
}

export interface GymBlock {
  exercises: ExerciseEntry[];
}

export type RunType = 'easy' | 'long' | 'tempo' | 'intervals' | 'fartlek' | 'race' | 'recovery';
export interface RunBlock {
  type: RunType;
  distanceKm: number;
  durationSec: number;
  elevationM?: number;
  avgHr?: number;
  intervals?: { reps: number; distanceM: number; restSec: number; targetPaceSecKm?: number };
}

export type SwimStroke = 'freestyle' | 'backstroke' | 'breaststroke' | 'butterfly' | 'medley' | 'mixed';
export interface SwimBlock {
  type: 'technique' | 'endurance' | 'speed' | 'mixed';
  stroke: SwimStroke;
  distanceM: number;
  durationSec: number;
  poolLengthM: 25 | 50 | 0; // 0 = aguas abiertas
  sets?: { reps: number; distanceM: number; restSec: number; stroke: SwimStroke }[];
}

export type FootballFocus =
  | 'technique'
  | 'speed'
  | 'acceleration'
  | 'endurance'
  | 'agility'
  | 'cod'
  | 'strength'
  | 'jumps'
  | 'prevention'
  | 'tactics';

export interface FootballBlock {
  kind: 'match' | 'training';
  minutes: number;
  goals: number;
  assists: number;
  position?: string;
  result?: 'win' | 'draw' | 'loss';
  scoreFor?: number;
  scoreAgainst?: number;
  focus: FootballFocus[];
}

export interface CyclingBlock {
  type: 'road' | 'mtb' | 'indoor' | 'commute';
  distanceKm: number;
  durationSec: number;
  elevationM?: number;
}

export interface MobilityBlock {
  focus: string[]; // zonas o tipo
  kind: 'mobility' | 'stretching' | 'yoga' | 'foam_roll' | 'recovery_walk';
}

export interface OtherBlock {
  activity: string;
  metrics: { label: string; value: string }[];
}

export interface WorkoutLog {
  id: string;
  sport: SportId;
  title: string;
  date: ISODate;
  startedAt: ISODateTime;
  durationMin: number;
  rpe?: number; // esfuerzo percibido global 1–10
  notes?: string;
  plannedId?: string;
  routineId?: string;
  gym?: GymBlock; // gym, home, calisthenics
  run?: RunBlock;
  swim?: SwimBlock;
  football?: FootballBlock;
  cycling?: CyclingBlock;
  mobility?: MobilityBlock;
  other?: OtherBlock;
}

/** Sesión de gimnasio en curso (se persiste para no perderla si se cierra la app). */
export interface ActiveSession {
  id: string;
  sport: SportId;
  title: string;
  startedAt: ISODateTime;
  plannedId?: string;
  routineId?: string;
  exercises: ExerciseEntry[];
}

// ───────────────────────── Plantillas y planificación ─────────────────────────

export interface TemplateExercise {
  exerciseId: string;
  sets: number;
  reps: string; // "8-10", "30s", "AMRAP"
  restSec: number;
  supersetGroup?: string;
  weightKg?: number;
  note?: string;
}

export interface Routine {
  id: string;
  name: string;
  sport: SportId;
  exercises: TemplateExercise[];
  createdAt: ISODateTime;
  source?: 'user' | 'coach';
}

/** Sesión propuesta por el motor del coach (también para deportes no-gym). */
export interface SessionPlan {
  title: string;
  sport: SportId;
  goal: GoalId;
  minutes: number;
  intensity: 'low' | 'moderate' | 'high';
  summary: string;
  warmup: string[];
  exercises: TemplateExercise[];
  /** Para deportes de resistencia o fútbol: bloques descriptivos. */
  blocks?: { label: string; detail: string }[];
  cooldown: string[];
  tags: string[];
}

export type PlanStatus = 'planned' | 'done' | 'skipped';

export interface PlannedSession {
  id: string;
  date: ISODate;
  sport: SportId;
  title: string;
  minutes: number;
  plan?: SessionPlan;
  routineId?: string;
  isMatch?: boolean;
  isRest?: boolean;
  programId?: string;
  status: PlanStatus;
  logId?: string;
}

export interface RecoveryLog {
  date: ISODate;
  sleepHours?: number;
  sleepQuality?: number; // 1–5
  fatigue?: number; // 1–5 (5 = muy cansado)
  soreness?: number; // 1–5
  mood?: number; // 1–5
  note?: string;
  demo?: boolean;
}

export type GoalKind = 'weekly_sessions' | 'weekly_minutes' | 'exercise_weight' | 'run_distance' | 'custom';
export interface Goal {
  id: string;
  kind: GoalKind;
  title: string;
  target: number;
  exerciseId?: string;
  sport?: SportId;
  deadline?: ISODate;
  createdAt: ISODateTime;
  manualProgress?: number; // solo para objetivos 'custom'
  archived?: boolean;
}

// ───────────────────────── Estado persistido ─────────────────────────

export interface PersistedState {
  schemaVersion: number;
  profile: UserProfile | null;
  settings: Settings;
  logs: WorkoutLog[];
  active: ActiveSession | null;
  routines: Routine[];
  customExercises: Exercise[];
  favorites: string[];
  plans: PlannedSession[];
  recovery: RecoveryLog[];
  goals: Goal[];
  challenges: { id: string; joinedAt: ISODate }[];
  friends: FriendSnapshot[];
  bodyScans: BodyScan[];
  demo: boolean; // true si se cargaron datos de demostración
}

/** Instantánea pública de un amigo, importada desde su enlace de atleta (sin servidor). */
export interface FriendSnapshot {
  v: 1;
  id: string;
  n: string; // nombre
  av: Omit<AvatarConfig, 'photo'>;
  lv: number; // nivel
  rk: string; // id de rango
  xp: number;
  st: number; // racha diaria
  sw: number; // racha semanal
  pr: number; // récords
  w: { s: number; m: number }[]; // últimas 4 semanas (0 = semana actual): sesiones y minutos
  sp: string[]; // deportes principales
  ch: { id: string; j: ISODate; c: number; t: number }[]; // retos activos
  ml?: number[]; // nivel medido de cada músculo (orden del catálogo, 0 = sin medir), para el cara a cara
  at: ISODate; // fecha de la instantánea
}
