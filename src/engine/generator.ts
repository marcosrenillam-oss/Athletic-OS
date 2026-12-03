import type {
  EquipmentId,
  Exercise,
  ExperienceLevel,
  GoalId,
  MovementPattern,
  MuscleId,
  SessionPlan,
  SportId,
  TemplateExercise,
} from '@/domain/types';
import { allExercises } from './exerciseLookup';
import { hasEquipment } from './substitutions';

/**
 * Motor de reglas del Smart Coach. 100 % local y determinista (con semilla
 * para variar). Selecciona ejercicios del catálogo por patrón de movimiento,
 * material, nivel, preferencias y zonas a evitar, y ajusta el volumen al tiempo.
 */

export type Focus = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'core' | 'conditioning' | 'mobility';

export interface CoachRequest {
  sport: SportId;
  goal: GoalId;
  minutes: number;
  equipment: EquipmentId[];
  level: ExperienceLevel;
  focus: Focus;
  avoid: MuscleId[];
  disliked: string[];
  easy?: boolean; // limitar intensidad por carga / recuperación
  /** Músculos concretos a priorizar (p. ej. tus puntos débiles medidos). */
  target?: MuscleId[];
  seed?: number;
}

// ───────── Utilidades ─────────

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

export const FOCUS_NAMES: Record<Focus, string> = {
  full: 'Cuerpo completo',
  upper: 'Tren superior',
  lower: 'Tren inferior',
  push: 'Empuje',
  pull: 'Tirón',
  core: 'Core',
  conditioning: 'Acondicionamiento',
  mobility: 'Movilidad',
};

const FOCUS_PATTERNS: Record<Focus, MovementPattern[]> = {
  full: ['squat', 'push_horizontal', 'hinge', 'pull_vertical', 'lunge', 'pull_horizontal', 'push_vertical', 'core_anti_extension', 'shoulder_raise', 'core_rotation'],
  upper: ['push_horizontal', 'pull_vertical', 'push_vertical', 'pull_horizontal', 'shoulder_raise', 'elbow_flexion', 'elbow_extension', 'core_anti_extension'],
  lower: ['squat', 'hinge', 'lunge', 'hip_extension', 'knee_flexion', 'calf', 'core_anti_extension', 'hip_adduction'],
  push: ['push_horizontal', 'push_vertical', 'push_horizontal', 'shoulder_raise', 'elbow_extension', 'core_anti_extension'],
  pull: ['pull_vertical', 'pull_horizontal', 'hinge', 'shoulder_raise', 'elbow_flexion', 'core_flexion'],
  core: ['core_anti_extension', 'core_rotation', 'core_flexion', 'hip_extension', 'core_anti_extension', 'carry'],
  conditioning: ['cardio', 'squat', 'push_horizontal', 'plyometric', 'core_anti_extension', 'lunge', 'pull_horizontal', 'cardio'],
  mobility: ['mobility', 'stretch', 'mobility', 'stretch', 'mobility', 'stretch', 'mobility', 'stretch'],
};

interface Params {
  sets: number;
  reps: string;
  restSec: number;
  workSec: number;
}

const GOAL_PARAMS: Partial<Record<GoalId, Params>> = {
  strength: { sets: 4, reps: '4-6', restSec: 150, workSec: 30 },
  hypertrophy: { sets: 3, reps: '8-12', restSec: 90, workSec: 40 },
  endurance: { sets: 3, reps: '15-20', restSec: 45, workSec: 50 },
  power: { sets: 4, reps: '3-5', restSec: 120, workSec: 20 },
  core: { sets: 3, reps: '10-15', restSec: 40, workSec: 40 },
  health: { sets: 2, reps: '10-12', restSec: 60, workSec: 40 },
  conditioning: { sets: 3, reps: '40 s', restSec: 20, workSec: 40 },
  fat_loss: { sets: 3, reps: '40 s', restSec: 20, workSec: 40 },
  cardio: { sets: 3, reps: '40 s', restSec: 20, workSec: 40 },
  mobility: { sets: 2, reps: '30-45 s', restSec: 10, workSec: 40 },
  speed: { sets: 4, reps: '3-5', restSec: 120, workSec: 20 },
};

const paramsFor = (goal: GoalId, level: ExperienceLevel, easy?: boolean): Params => {
  const p = { ...(GOAL_PARAMS[goal] ?? GOAL_PARAMS.hypertrophy!) };
  if (level === 'beginner' && p.sets > 2) p.sets -= 1;
  if (level === 'advanced' && (goal === 'strength' || goal === 'hypertrophy')) p.sets += 1;
  if (easy) {
    p.sets = Math.max(2, p.sets - 1);
    if (goal === 'strength' || goal === 'power') p.reps = '6-8';
  }
  return p;
};

const maxDifficulty = (l: ExperienceLevel) => (l === 'beginner' ? 1 : l === 'intermediate' ? 2 : 3);

/** Tiempo estimado (segundos) de un ejercicio de plantilla. */
export const estimateSec = (t: TemplateExercise, workSec = 40) => {
  const secs = t.reps.match(/(\d+)\s*s/);
  const w = secs ? Number(secs[1]) : workSec;
  const sides = t.reps.includes('/lado') ? 2 : 1;
  return t.sets * (w * sides + t.restSec);
};

export const estimateMinutes = (exs: TemplateExercise[]) => Math.round(exs.reduce((s, t) => s + estimateSec(t), 0) / 60);

const candidatesFor = (req: CoachRequest, pattern: MovementPattern, used: Set<string>): Exercise[] => {
  const cap = maxDifficulty(req.level);
  return allExercises().filter(
    (x) =>
      x.pattern === pattern &&
      !used.has(x.id) &&
      !req.disliked.includes(x.id) &&
      !x.primary.some((m) => req.avoid.includes(m)) &&
      x.difficulty <= cap &&
      hasEquipment(x, req.equipment),
  );
};

const NO_TARGET_PATTERNS: MovementPattern[] = ['mobility', 'stretch', 'cardio', 'sprint', 'agility'];
/** Candidatos que trabajan un músculo concreto como principal. */
const candidatesForMuscle = (req: CoachRequest, m: MuscleId, used: Set<string>): Exercise[] => {
  const cap = maxDifficulty(req.level);
  return allExercises().filter(
    (x) =>
      x.primary.includes(m) &&
      !NO_TARGET_PATTERNS.includes(x.pattern) &&
      !used.has(x.id) &&
      !req.disliked.includes(x.id) &&
      !x.primary.some((p) => req.avoid.includes(p)) &&
      x.difficulty <= cap &&
      hasEquipment(x, req.equipment),
  );
};

const scoreExercise = (x: Exercise, req: CoachRequest, r: () => number) => {
  let s = r() * 1.5;
  if (x.goals.includes(req.goal)) s += 2;
  if (x.sports.includes(req.sport)) s += 1.5;
  if (req.goal === 'strength' && x.metric === 'weight_reps' && !x.tags?.includes('isolation')) s += 1.5;
  if (req.goal === 'strength' && x.tags?.includes('isolation')) s -= 2;
  if (req.level === 'beginner' && x.difficulty === 1) s += 1;
  if (req.level === 'advanced' && x.difficulty >= 2) s += 0.8;
  if (x.custom) s += 0.5;
  return s;
};

/** Selecciona ejercicios por patrón hasta llenar el tiempo disponible. */
const buildExercises = (req: CoachRequest, focus: Focus, params: Params, workBudgetSec: number, superset: boolean) => {
  const r = rng(req.seed ?? 1);
  const used = new Set<string>();
  const out: TemplateExercise[] = [];
  const patterns = FOCUS_PATTERNS[focus];
  let spent = 0;
  let guard = 0;
  const targets = req.target?.filter((m) => !req.avoid.includes(m)) ?? [];
  for (let i = 0; spent < workBudgetSec && guard < 24; i++, guard++) {
    const pattern = patterns[i % patterns.length];
    const cands = targets.length ? candidatesForMuscle(req, targets[i % targets.length], used) : candidatesFor(req, pattern, used);
    if (!cands.length) continue;
    const pick = cands.map((x) => ({ x, s: scoreExercise(x, req, r) })).sort((a, b) => b.s - a.s)[0].x;
    const isAccessory = pick.tags?.includes('isolation') || ['shoulder_raise', 'elbow_flexion', 'elbow_extension', 'calf'].includes(pick.pattern);
    const timeBased = pick.metric === 'time' || params.reps.endsWith('s');
    const t: TemplateExercise = {
      exerciseId: pick.id,
      sets: isAccessory && req.goal === 'strength' ? 3 : params.sets,
      reps:
        pick.metric === 'time'
          ? pick.rec.reps
          : timeBased
            ? params.reps
            : pick.metric === 'distance'
              ? pick.rec.reps
              : isAccessory && req.goal === 'strength'
                ? '10-12'
                : pick.tags?.includes('unilateral')
                  ? `${params.reps} /lado`
                  : params.reps,
      restSec: isAccessory && req.goal === 'strength' ? 75 : params.restSec,
    };
    const cost = estimateSec(t, params.workSec) * (superset ? 0.75 : 1);
    if (spent + cost > workBudgetSec * 1.08 && out.length >= 2) break;
    used.add(pick.id);
    out.push(t);
    spent += cost;
  }
  if (superset) {
    for (let i = 0; i + 1 < out.length; i += 2) {
      const g = `S${i / 2 + 1}`;
      out[i].supersetGroup = g;
      out[i + 1].supersetGroup = g;
      out[i].restSec = 15;
    }
  }
  return out;
};

const WARMUPS: Record<string, string[]> = {
  strength: ['3 min de cardio suave', 'Movilidad de cadera y hombros', 'Series de aproximación progresivas en el primer ejercicio'],
  default: ['3 min de cardio suave (jumping jacks, comba o bici)', 'Movilidad dinámica: gato-camello, rotaciones de cadera', '1 serie ligera de cada ejercicio principal'],
  mobility: ['Respiración diafragmática 1 min', 'Movimientos articulares suaves de cuello a tobillos'],
};
const COOLDOWNS: Record<string, string[]> = {
  default: ['Caminar 2 min', 'Estiramientos suaves de los grupos trabajados', 'Registrar sensaciones y RPE'],
  mobility: ['Postura del niño 1 min', 'Respiración lenta 1 min'],
};

const intensityOf = (goal: GoalId, easy?: boolean): SessionPlan['intensity'] =>
  easy || goal === 'mobility' || goal === 'health' ? 'low' : goal === 'strength' || goal === 'power' || goal === 'conditioning' || goal === 'speed' ? 'high' : 'moderate';

// ───────── Sesiones de fuerza / casa / calistenia ─────────

export interface SessionOption {
  id: string;
  name: string;
  difference: string;
  plan: SessionPlan;
}

export const generateStrengthOptions = (req: CoachRequest): SessionOption[] => {
  const params = paramsFor(req.goal, req.level, req.easy);
  const warm = req.minutes <= 20 ? 3 : 6;
  const cool = req.minutes <= 20 ? 2 : 4;
  const budget = Math.max(6, req.minutes - warm - cool) * 60;
  const focus = req.goal === 'mobility' ? 'mobility' : ['conditioning', 'fat_loss', 'cardio'].includes(req.goal) && req.focus === 'full' ? 'conditioning' : req.focus;
  const warmup = focus === 'mobility' ? WARMUPS.mobility : req.goal === 'strength' ? WARMUPS.strength : WARMUPS.default;
  const cooldown = focus === 'mobility' ? COOLDOWNS.mobility : COOLDOWNS.default;
  const intensity = intensityOf(req.goal, req.easy);

  const mk = (id: string, name: string, difference: string, exs: TemplateExercise[], tags: string[], extraSummary = ''): SessionOption => ({
    id,
    name,
    difference,
    plan: {
      title: `${req.target?.length ? 'Puntos débiles' : FOCUS_NAMES[focus]} · ${name}`,
      sport: req.sport,
      goal: req.goal,
      minutes: warm + cool + estimateMinutes(exs),
      intensity,
      summary: `${exs.length} ejercicios · ${exs.reduce((n, e) => n + e.sets, 0)} series${extraSummary}`,
      warmup,
      exercises: exs,
      cooldown,
      tags,
    },
  });

  const options: SessionOption[] = [];
  const classic = buildExercises({ ...req, seed: (req.seed ?? 1) * 7 }, focus, params, budget, false);
  if (classic.length) options.push(mk('classic', 'Series clásicas', 'Series completas con descanso entre cada una. Máxima calidad por serie.', classic, ['series']));

  if (focus !== 'mobility') {
    const ss = buildExercises({ ...req, seed: (req.seed ?? 1) * 13 + 3 }, focus, params, budget, true);
    if (ss.length >= 4)
      options.push(mk('superset', 'Superseries', 'Ejercicios en parejas sin descanso entre ellos: más trabajo en el mismo tiempo.', ss, ['superseries']));

    const circuitParams: Params = { sets: req.level === 'beginner' ? 2 : 3, reps: req.easy ? '30 s' : '40 s', restSec: 20, workSec: req.easy ? 30 : 40 };
    const circ = buildExercises({ ...req, seed: (req.seed ?? 1) * 31 + 5 }, focus, circuitParams, budget, false);
    if (circ.length >= 4) {
      const rounds = circuitParams.sets;
      circ.forEach((c) => (c.supersetGroup = 'C1'));
      options.push(
        mk('circuit', 'Circuito', `Todos los ejercicios seguidos por tiempo, ${rounds} vueltas. Más pulsaciones, menos carga.`, circ, ['circuito'], ` · ${rounds} vueltas`),
      );
    }
  }
  return options;
};

// ───────── Sesiones de deportes de resistencia y fútbol ─────────

interface EnduranceTemplate {
  id: string;
  sport: SportId;
  goals: GoalId[];
  name: string;
  difference: string;
  intensity: SessionPlan['intensity'];
  minMinutes: number;
  levels: ExperienceLevel[];
  build: (min: number, level: ExperienceLevel) => { blocks: { label: string; detail: string }[]; exercises?: TemplateExercise[] };
}

const lvl = <T,>(l: ExperienceLevel, b: T, i: T, a: T) => (l === 'beginner' ? b : l === 'intermediate' ? i : a);

export const ENDURANCE_TEMPLATES: EnduranceTemplate[] = [
  // Running
  {
    id: 'run_easy', sport: 'running', goals: ['endurance', 'cardio', 'health', 'fat_loss'], name: 'Rodaje suave', intensity: 'low', minMinutes: 20,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Ritmo conversacional. Construye base aeróbica sin fatiga.',
    build: (m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: '5 min caminando rápido o trote muy suave' },
        { label: 'Rodaje', detail: `${m - 10} min a ritmo cómodo (puedes hablar)${l === 'beginner' ? '. Alterna 4 min trote / 1 min caminar si lo necesitas' : ''}` },
        { label: 'Vuelta a la calma', detail: '5 min caminando + estiramientos de gemelo y flexores' },
      ],
    }),
  },
  {
    id: 'run_intervals', sport: 'running', goals: ['speed', 'cardio', 'endurance'], name: 'Series', intensity: 'high', minMinutes: 30,
    levels: ['intermediate', 'advanced'], difference: 'Repeticiones rápidas con recuperación. Mejora el VO₂máx y el ritmo.',
    build: (m, l) => {
      const reps = Math.max(4, Math.min(lvl(l, 5, 8, 10), Math.floor((m - 20) / 3)));
      return {
        blocks: [
          { label: 'Calentamiento', detail: '10 min de trote + 4 progresivos de 80 m' },
          { label: 'Series', detail: `${reps} × 400 m a ritmo de 5 km, recuperación 90 s trotando` },
          { label: 'Vuelta a la calma', detail: '8 min de trote suave' },
        ],
      };
    },
  },
  {
    id: 'run_tempo', sport: 'running', goals: ['endurance', 'speed'], name: 'Tempo', intensity: 'moderate', minMinutes: 30,
    levels: ['intermediate', 'advanced'], difference: 'Bloque continuo a ritmo "cómodamente duro". Eleva el umbral.',
    build: (m) => ({
      blocks: [
        { label: 'Calentamiento', detail: '10 min de trote suave' },
        { label: 'Tempo', detail: `${Math.max(10, Math.round((m - 20) * 0.8))} min a ritmo de umbral (frases cortas)` },
        { label: 'Vuelta a la calma', detail: '10 min suave' },
      ],
    }),
  },
  {
    id: 'run_walk', sport: 'running', goals: ['endurance', 'health', 'cardio', 'fat_loss'], name: 'Carrera-caminata', intensity: 'low', minMinutes: 20,
    levels: ['beginner'], difference: 'Alterna correr y caminar. Ideal para empezar sin sobrecargar.',
    build: (m) => ({
      blocks: [
        { label: 'Calentamiento', detail: '5 min caminando' },
        { label: 'Bloques', detail: `${Math.floor((m - 10) / 3)} × (1 min trote suave + 2 min caminando)` },
        { label: 'Vuelta a la calma', detail: '5 min caminando' },
      ],
    }),
  },
  {
    id: 'run_hills', sport: 'running', goals: ['speed', 'power', 'strength'], name: 'Cuestas', intensity: 'high', minMinutes: 30,
    levels: ['intermediate', 'advanced'], difference: 'Fuerza específica en pendiente con poco impacto.',
    build: (m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: '12 min de trote + skipping A' },
        { label: 'Cuestas', detail: `${lvl(l, 6, 8, 10)} × 10–15 s subiendo fuerte, bajada caminando` },
        { label: 'Rodaje', detail: `${Math.max(5, m - 30)} min suave` },
      ],
      exercises: [{ exerciseId: 'hill_sprint', sets: lvl(l, 6, 8, 10), reps: '10-15 s', restSec: 90 }],
    }),
  },
  {
    id: 'run_long', sport: 'running', goals: ['endurance'], name: 'Tirada larga', intensity: 'moderate', minMinutes: 60,
    levels: ['intermediate', 'advanced'], difference: 'Más tiempo a ritmo suave. Resistencia específica para carreras largas.',
    build: (m) => ({ blocks: [{ label: 'Tirada', detail: `${m} min continuos a ritmo suave, hidratación cada 20–30 min` }] }),
  },
  // Natación
  {
    id: 'swim_tech', sport: 'swimming', goals: ['health', 'endurance', 'mobility'], name: 'Técnica', intensity: 'low', minMinutes: 25,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Ejercicios de técnica para nadar más eficiente.',
    build: (m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: `${lvl(l, 100, 200, 300)} m suave a estilos` },
        { label: 'Técnica', detail: `${Math.max(4, Math.floor((m - 15) / 3))} × 50 m: crol con un brazo, recobro de dedos, patada lateral (20 s descanso)` },
        { label: 'Nado continuo', detail: `${lvl(l, 100, 200, 400)} m crol cuidando la técnica` },
        { label: 'Vuelta a la calma', detail: '100 m suave' },
      ],
    }),
  },
  {
    id: 'swim_endurance', sport: 'swimming', goals: ['endurance', 'cardio', 'fat_loss'], name: 'Resistencia', intensity: 'moderate', minMinutes: 30,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Bloques largos a ritmo constante.',
    build: (m, l) => {
      const reps = Math.max(3, Math.floor((m - 12) / lvl(l, 5, 4, 3)));
      return {
        blocks: [
          { label: 'Calentamiento', detail: '200 m suave' },
          { label: 'Principal', detail: `${reps} × ${lvl(l, 100, 200, 300)} m crol a ritmo constante, 30 s descanso` },
          { label: 'Vuelta a la calma', detail: '100 m espalda suave' },
        ],
      };
    },
  },
  {
    id: 'swim_speed', sport: 'swimming', goals: ['speed', 'power'], name: 'Velocidad', intensity: 'high', minMinutes: 30,
    levels: ['intermediate', 'advanced'], difference: 'Repeticiones cortas y rápidas con descanso amplio.',
    build: (_m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: '300 m progresivos' },
        { label: 'Velocidad', detail: `${lvl(l, 6, 8, 12)} × 25 m muy rápido, 45 s descanso` },
        { label: 'Ritmo', detail: `${lvl(l, 3, 4, 6)} × 100 m a ritmo de prueba, 60 s descanso` },
        { label: 'Vuelta a la calma', detail: '200 m suave' },
      ],
    }),
  },
  // Ciclismo
  {
    id: 'bike_endurance', sport: 'cycling', goals: ['endurance', 'cardio', 'fat_loss', 'health'], name: 'Fondo', intensity: 'low', minMinutes: 30,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Rodar a intensidad baja y cadencia ágil.',
    build: (m) => ({ blocks: [{ label: 'Rodaje', detail: `${m} min en zona cómoda, cadencia 85–95 rpm` }] }),
  },
  {
    id: 'bike_intervals', sport: 'cycling', goals: ['cardio', 'speed', 'power'], name: 'Intervalos', intensity: 'high', minMinutes: 30,
    levels: ['intermediate', 'advanced'], difference: 'Bloques intensos con recuperación activa.',
    build: (m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: '10 min progresivos' },
        { label: 'Intervalos', detail: `${Math.max(4, Math.floor((m - 20) / 4))} × (${lvl(l, 1, 2, 3)} min fuerte + 2 min suave)` },
        { label: 'Vuelta a la calma', detail: '10 min suave' },
      ],
    }),
  },
  // Fútbol
  {
    id: 'fb_speed', sport: 'football', goals: ['speed', 'power'], name: 'Velocidad y aceleración', intensity: 'high', minMinutes: 30,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Arrancadas, esprints cortos y saltos con recuperación completa.',
    build: (_m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: '8 min: trote, skipping, movilidad dinámica y 3 progresivos' },
        { label: 'Aceleración', detail: 'Salidas desde diferentes posiciones' },
        { label: 'Velocidad', detail: 'Esprints de 20–30 m a máxima velocidad' },
        { label: 'Potencia', detail: 'Saltos horizontales con aterrizaje estable' },
      ],
      exercises: [
        { exerciseId: 'acceleration_start', sets: lvl(l, 6, 8, 8), reps: '10 m', restSec: 60 },
        { exerciseId: 'sprint_short', sets: lvl(l, 4, 6, 8), reps: '20-30 m', restSec: 90 },
        { exerciseId: 'broad_jump', sets: 3, reps: '4', restSec: 75 },
      ],
    }),
  },
  {
    id: 'fb_agility', sport: 'football', goals: ['speed', 'conditioning'], name: 'Agilidad y cambios de dirección', intensity: 'moderate', minMinutes: 30,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Frenadas, giros y pies rápidos con balón.',
    build: () => ({
      blocks: [
        { label: 'Calentamiento', detail: '8 min de movilidad y técnica de carrera' },
        { label: 'Agilidad', detail: 'Circuito de conos: zigzag y 5-10-5' },
        { label: 'Con balón', detail: 'Conducción entre conos y pases contra pared' },
      ],
      exercises: [
        { exerciseId: 'cone_zigzag', sets: 6, reps: '1', restSec: 45 },
        { exerciseId: 'shuttle_505', sets: 5, reps: '1', restSec: 60 },
        { exerciseId: 'cone_dribbling', sets: 5, reps: '1 recorrido', restSec: 45 },
      ],
    }),
  },
  {
    id: 'fb_endurance', sport: 'football', goals: ['endurance', 'conditioning', 'cardio'], name: 'Resistencia intermitente', intensity: 'high', minMinutes: 30,
    levels: ['intermediate', 'advanced'], difference: 'Esfuerzos intermitentes que imitan el partido.',
    build: (m, l) => ({
      blocks: [
        { label: 'Calentamiento', detail: '10 min progresivos' },
        { label: 'Intermitente', detail: `${lvl(l, 2, 3, 4)} bloques de ${Math.max(4, Math.floor((m - 20) / 4))} min: 15 s rápido / 15 s trote` },
        { label: 'Vuelta a la calma', detail: '5 min trote + estiramientos' },
      ],
    }),
  },
  {
    id: 'fb_prevention', sport: 'football', goals: ['health', 'strength'], name: 'Fuerza y prevención', intensity: 'moderate', minMinutes: 25,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Isquios, aductores, core y gemelos: lo que más se carga en el fútbol.',
    build: (_m, l) => ({
      blocks: [{ label: 'Calentamiento', detail: '5 min de movilidad dinámica' }],
      exercises: [
        { exerciseId: l === 'beginner' ? 'slider_leg_curl' : 'nordic_curl', sets: 3, reps: l === 'beginner' ? '8-10' : '4-6', restSec: 90 },
        { exerciseId: l === 'beginner' ? 'side_plank' : 'copenhagen_plank', sets: 3, reps: '20 s /lado', restSec: 45 },
        { exerciseId: 'bulgarian_split_squat', sets: 3, reps: '8 /lado', restSec: 60 },
        { exerciseId: 'single_leg_calf_raise', sets: 3, reps: '12 /lado', restSec: 45 },
        { exerciseId: 'pallof_press', sets: 2, reps: '10 /lado', restSec: 30 },
      ],
    }),
  },
  {
    id: 'fb_technique', sport: 'football', goals: ['conditioning', 'health'], name: 'Técnica individual', intensity: 'low', minMinutes: 20,
    levels: ['beginner', 'intermediate', 'advanced'], difference: 'Contacto con balón, control y pase con ambas piernas.',
    build: () => ({
      blocks: [{ label: 'Calentamiento', detail: '5 min de conducción suave' }],
      exercises: [
        { exerciseId: 'juggling', sets: 5, reps: 'máximo', restSec: 30 },
        { exerciseId: 'wall_passes', sets: 4, reps: '60 s', restSec: 30 },
        { exerciseId: 'cone_dribbling', sets: 5, reps: '1 recorrido', restSec: 45 },
      ],
    }),
  },
];

export const generateEnduranceOptions = (req: CoachRequest): SessionOption[] => {
  const pool = ENDURANCE_TEMPLATES.filter((t) => t.sport === req.sport && t.levels.includes(req.level));
  const ranked = pool
    .filter((t) => !req.easy || t.intensity !== 'high')
    .map((t) => ({ t, s: (t.goals.includes(req.goal) ? 3 : 0) + (req.minutes >= t.minMinutes ? 2 : -3) + (t.goals[0] === req.goal ? 1 : 0) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  return ranked.map(({ t }) => {
    const min = Math.max(t.minMinutes, req.minutes);
    const b = t.build(min, req.level);
    return {
      id: t.id,
      name: t.name,
      difference: t.difference,
      plan: {
        title: t.name,
        sport: t.sport,
        goal: req.goal,
        minutes: min,
        intensity: req.easy && t.intensity === 'moderate' ? 'low' : t.intensity,
        summary: b.blocks.map((x) => x.label).join(' · '),
        warmup: [],
        exercises: b.exercises ?? [],
        blocks: b.blocks,
        cooldown: [],
        tags: [t.id],
      },
    };
  });
};

export const generateOptions = (req: CoachRequest): SessionOption[] =>
  ['running', 'swimming', 'cycling', 'football'].includes(req.sport) ? generateEnduranceOptions(req) : generateStrengthOptions(req);
