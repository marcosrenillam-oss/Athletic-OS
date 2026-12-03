import type { EquipmentId, ExperienceLevel, GoalId, MuscleId, SessionPlan, SportId, UserProfile } from '@/domain/types';
import { generateOptions, type CoachRequest, type Focus } from './generator';

// ───────────────────────── Intérprete de peticiones (sin IA) ─────────────────────────

export interface ParsedIntent {
  kind: 'session' | 'week' | 'month';
  sport?: SportId;
  sports?: SportId[];
  goal?: GoalId;
  minutes?: number;
  daysPerWeek?: number;
  equipment?: EquipmentId[];
  focus?: Focus;
  level?: ExperienceLevel;
  understood: string[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const SPORT_WORDS: [RegExp, SportId, string][] = [
  [/futbol|partido|futbolista/, 'football', 'Fútbol'],
  [/correr|running|carrera|rodaje|maraton|10 ?k|5 ?k/, 'running', 'Running'],
  [/nadar|natacion|piscina/, 'swimming', 'Natación'],
  [/bici|ciclismo|rodillo/, 'cycling', 'Ciclismo'],
  [/calistenia|peso corporal/, 'calisthenics', 'Calistenia'],
  [/gimnasio|gym|pesas/, 'gym', 'Gimnasio'],
  [/casa|hogar|salon/, 'home', 'En casa'],
  [/movilidad|estirar|estiramiento|yoga|flexibilidad/, 'mobility', 'Movilidad'],
];

const GOAL_WORDS: [RegExp, GoalId, string][] = [
  [/fuerza|mas fuerte/, 'strength', 'Fuerza'],
  [/hipertrofia|masa|musculo|volumen|tonificar/, 'hypertrophy', 'Hipertrofia'],
  [/velocidad|rapido|sprint|explosiv/, 'speed', 'Velocidad'],
  [/potencia|salto|saltar/, 'power', 'Potencia'],
  [/resistencia|aguantar|fondo/, 'endurance', 'Resistencia'],
  [/cardio|aerobic/, 'cardio', 'Cardio'],
  [/adelgazar|perder (peso|grasa)|quemar/, 'fat_loss', 'Perder grasa'],
  [/core|abdomen|abdominal|abs\b/, 'core', 'Core'],
  [/movilidad|flexibilidad|estirar/, 'mobility', 'Movilidad'],
  [/forma|condicion|acondicionamiento/, 'conditioning', 'Condición física'],
  [/salud|bienestar|suave/, 'health', 'Salud'],
];

const FOCUS_WORDS: [RegExp, Focus, string][] = [
  [/pierna|tren inferior|gluteo|cuadricep/, 'lower', 'Tren inferior'],
  [/tren superior|brazo|pecho|hombro|espalda/, 'upper', 'Tren superior'],
  [/empuje|push/, 'push', 'Empuje'],
  [/tiron|pull/, 'pull', 'Tirón'],
  [/cuerpo completo|full ?body|todo el cuerpo/, 'full', 'Cuerpo completo'],
];

export const parseIntent = (text: string): ParsedIntent => {
  const t = norm(text);
  const out: ParsedIntent = { kind: 'session', understood: [] };

  const sports = SPORT_WORDS.filter(([re]) => re.test(t));
  if (sports.length) {
    out.sports = [...new Set(sports.map((s) => s[1]))];
    out.sport = out.sports[0];
    out.understood.push(sports.map((s) => s[2]).join(' + '));
  }
  const goal = GOAL_WORDS.find(([re]) => re.test(t));
  if (goal) {
    out.goal = goal[1];
    out.understood.push(`Objetivo: ${goal[2]}`);
  }
  const focus = FOCUS_WORDS.find(([re]) => re.test(t));
  if (focus) {
    out.focus = focus[1];
    out.understood.push(focus[2]);
  }
  const min = t.match(/(\d{1,3})\s*(min|minutos|')/);
  const hours = t.match(/(\d(?:[.,]5)?)\s*(h|hora|horas)\b/);
  if (min) out.minutes = Number(min[1]);
  else if (hours) out.minutes = Math.round(Number(hours[1].replace(',', '.')) * 60);
  else if (/rapid|corta|poco tiempo/.test(t)) out.minutes = 20;
  if (out.minutes) out.understood.push(`${out.minutes} min`);

  const days = t.match(/(\d|dos|tres|cuatro|cinco|seis)\s*dias/);
  const numWords: Record<string, number> = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
  if (days) {
    out.daysPerWeek = Number(days[1]) || numWords[days[1]];
    out.kind = 'week';
    out.understood.push(`${out.daysPerWeek} días/semana`);
  }
  if (/mes|mensual|4 semanas|cuatro semanas|programa/.test(t)) {
    out.kind = 'month';
    out.understood.push('Plan mensual');
  } else if (/semana|planificacion|plan\b|combinar|organiza/.test(t) && out.kind === 'session') {
    out.kind = 'week';
    out.understood.push('Plan semanal');
  }

  if (/sin material|sin equipo|nada de material/.test(t)) {
    out.equipment = ['none'];
    out.understood.push('Sin material');
    if (!out.sport) out.sport = 'home';
  } else {
    const eq: EquipmentId[] = [];
    if (/mancuerna/.test(t)) eq.push('dumbbells');
    if (/banda|goma/.test(t)) eq.push('bands');
    if (/kettlebell|pesa rusa/.test(t)) eq.push('kettlebell');
    if (/barra de dominadas|dominadas/.test(t)) eq.push('pullup_bar');
    if (eq.length) {
      out.equipment = ['none', ...eq];
      out.understood.push(`Material: ${eq.length}`);
    }
  }
  if (/principiante|empezar|empiezo|novato|iniciacion/.test(t)) {
    out.level = 'beginner';
    out.understood.push('Nivel principiante');
  } else if (/avanzad/.test(t)) {
    out.level = 'advanced';
    out.understood.push('Nivel avanzado');
  }
  if (out.goal === 'mobility' && !out.sport) out.sport = 'mobility';
  if (out.sport === 'mobility' && !out.goal) out.goal = 'mobility';
  return out;
};

// ───────────────────────── Planificador semanal / mensual ─────────────────────────

export interface WeekSlot {
  weekday: number; // 0 = lunes
  sport: SportId;
  plan: SessionPlan | null; // null = descanso
  hard: boolean;
}

export interface PlanInput {
  days: number[]; // días disponibles (0 = lunes)
  sports: SportId[];
  goal: GoalId;
  minutes: number;
  equipment: EquipmentId[];
  level: ExperienceLevel;
  avoid: MuscleId[];
  disliked: string[];
  seed?: number;
}

const STRENGTH = new Set<SportId>(['gym', 'home', 'calisthenics']);

const splitFor = (n: number, level: ExperienceLevel): Focus[] => {
  if (n <= 2) return Array(n).fill('full');
  if (n === 3) return level === 'beginner' ? ['full', 'full', 'full'] : ['push', 'lower', 'pull'];
  if (n === 4) return ['upper', 'lower', 'upper', 'lower'];
  if (n === 5) return ['upper', 'lower', 'push', 'pull', 'lower'];
  return ['push', 'pull', 'lower', 'push', 'pull', 'lower'];
};

const defaultGoalFor = (sport: SportId, goal: GoalId): GoalId => {
  if (STRENGTH.has(sport)) return ['speed', 'cardio', 'endurance'].includes(goal) ? 'strength' : goal;
  if (sport === 'mobility') return 'mobility';
  return goal;
};

/**
 * Reparte deportes en los días disponibles evitando dos días intensos seguidos
 * cuando es posible. Las sesiones de resistencia tras un día intenso se
 * generan en modo suave.
 */
export const planWeek = (input: PlanInput): WeekSlot[] => {
  const days = [...input.days].sort((a, b) => a - b);
  const sports = input.sports.length ? input.sports : ['gym' as SportId];
  // Reparto proporcional: rota la lista de deportes
  const assigned: SportId[] = days.map((_, i) => sports[i % sports.length]);
  const strengthDays = assigned.filter((s) => STRENGTH.has(s)).length;
  const split = splitFor(strengthDays, input.level);
  let si = 0;
  let prevHard = false;
  let prevDay = -2;

  return days.map((wd, i) => {
    const sport = assigned[i];
    const consecutive = wd - prevDay === 1;
    const nextSport = assigned[i + 1];
    let focus: Focus = 'full';
    if (STRENGTH.has(sport)) {
      focus = split[si++] ?? 'full';
      // Evitar pierna pesada justo antes de fútbol o carrera
      if (focus === 'lower' && (nextSport === 'football' || nextSport === 'running') && days[i + 1] - wd === 1) focus = 'upper';
    }
    const easy = consecutive && prevHard;
    const req: CoachRequest = {
      sport,
      goal: defaultGoalFor(sport, input.goal),
      minutes: input.minutes,
      equipment: sport === 'gym' ? [...new Set<EquipmentId>([...input.equipment, 'barbell', 'dumbbells', 'bench', 'machines', 'cable', 'pullup_bar'])] : input.equipment,
      level: input.level,
      focus,
      avoid: input.avoid,
      disliked: input.disliked,
      easy,
      seed: (input.seed ?? 1) + i * 17,
    };
    const opt = generateOptions(req)[0];
    const hard = !!opt && opt.plan.intensity === 'high';
    prevHard = hard || (STRENGTH.has(sport) && !easy);
    prevDay = wd;
    return { weekday: wd, sport, plan: opt?.plan ?? null, hard };
  });
};

/**
 * Programa de 4 semanas: semanas 1–3 de progresión (la 3.ª suma una serie a
 * los ejercicios principales) y semana 4 de descarga (volumen reducido).
 */
export const planMonth = (input: PlanInput): { week: number; label: string; slots: WeekSlot[] }[] => {
  const base = planWeek(input);
  return [1, 2, 3, 4].map((w) => {
    const slots = base.map((s) => {
      if (!s.plan) return s;
      const exercises = s.plan.exercises.map((e, idx) => {
        if (w === 3 && idx < 2) return { ...e, sets: e.sets + 1 };
        if (w === 4) return { ...e, sets: Math.max(1, e.sets - 1) };
        return e;
      });
      const plan: SessionPlan = {
        ...s.plan,
        exercises,
        intensity: w === 4 ? 'low' : s.plan.intensity,
        title: w === 4 ? `${s.plan.title} (descarga)` : s.plan.title,
        tags: [...s.plan.tags, `semana-${w}`],
      };
      return { ...s, plan, hard: w === 4 ? false : s.hard };
    });
    const label = w === 4 ? 'Descarga' : w === 3 ? 'Sobrecarga' : w === 2 ? 'Progresión' : 'Adaptación';
    return { week: w, label, slots };
  });
};

export const requestFromProfile = (p: UserProfile | null, over: Partial<CoachRequest> = {}): CoachRequest => ({
  sport: over.sport ?? (p?.place === 'home' ? 'home' : 'gym'),
  goal: over.goal ?? p?.goals[0] ?? 'hypertrophy',
  minutes: over.minutes ?? p?.sessionMinutes ?? 45,
  equipment: over.equipment ?? p?.equipment ?? ['none'],
  level: over.level ?? p?.level ?? 'beginner',
  focus: over.focus ?? 'full',
  avoid: over.avoid ?? p?.avoidMuscles ?? [],
  disliked: over.disliked ?? p?.dislikedExercises ?? [],
  easy: over.easy,
  target: over.target,
  seed: over.seed ?? 1,
});
