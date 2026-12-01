import type { ISODate, SportId, WorkoutLog } from '@/domain/types';
import { sortLogs, prEvents, type RecordsResult } from './records';
import { isValidLog } from './validity';
import { logVolume } from './metrics';
import { addDays, diffDays, startOfWeek } from '@/utils/date';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: 'flame' | 'trophy' | 'medal' | 'zap' | 'target' | 'mountain' | 'waves' | 'footprints' | 'dumbbell' | 'calendar' | 'compass' | 'star';
  tier: BadgeTier;
}

export interface UnlockedAchievement extends AchievementDef {
  unlockedAt?: ISODate;
  progress: number; // 0–1
  progressLabel: string;
}

interface Rule extends AchievementDef {
  /** Devuelve fecha de desbloqueo (recorriendo cronológicamente) y progreso actual. */
  eval: (ctx: Ctx) => { at?: ISODate; cur: number; target: number };
}

interface Ctx {
  logs: WorkoutLog[]; // válidos, ordenados
  records: RecordsResult;
}

const countRule = (id: string, name: string, n: number, tier: BadgeTier, icon: AchievementDef['icon'], filter: (l: WorkoutLog) => boolean = () => true, desc?: string): Rule => ({
  id, name, tier, icon,
  description: desc ?? `Completa ${n} entrenamientos válidos`,
  eval: ({ logs }) => {
    const f = logs.filter(filter);
    return { at: f[n - 1]?.date, cur: Math.min(f.length, n), target: n };
  },
});

const cumulative = (id: string, name: string, target: number, tier: BadgeTier, icon: AchievementDef['icon'], metric: (l: WorkoutLog) => number, desc: string): Rule => ({
  id, name, tier, icon, description: desc,
  eval: ({ logs }) => {
    let acc = 0;
    for (const l of logs) {
      acc += metric(l);
      if (acc >= target) return { at: l.date, cur: target, target };
    }
    return { cur: acc, target };
  },
});

const streakRule = (id: string, name: string, days: number, tier: BadgeTier): Rule => ({
  id, name, tier, icon: 'flame', description: `${days} días seguidos con actividad`,
  eval: ({ logs }) => {
    const ds = [...new Set(logs.map((l) => l.date))].sort();
    let run = 0, best = 0, prev: string | null = null;
    for (const d of ds) {
      run = prev && diffDays(d, prev) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      if (run >= days) return { at: d, cur: days, target: days };
      prev = d;
    }
    return { cur: best, target: days };
  },
});

const weeksRule = (id: string, name: string, weeks: number, tier: BadgeTier): Rule => ({
  id, name, tier, icon: 'calendar', description: `${weeks} semanas seguidas con 2+ sesiones`,
  eval: ({ logs }) => {
    const wc: Record<string, { n: number; last: ISODate }> = {};
    for (const l of logs) {
      const w = startOfWeek(l.date);
      wc[w] = { n: (wc[w]?.n ?? 0) + 1, last: l.date };
    }
    const ws = Object.keys(wc).filter((w) => wc[w].n >= 2).sort();
    let run = 0, best = 0, prev: string | null = null;
    for (const w of ws) {
      run = prev && addDays(prev, 7) === w ? run + 1 : 1;
      best = Math.max(best, run);
      if (run >= weeks) return { at: wc[w].last, cur: weeks, target: weeks };
      prev = w;
    }
    return { cur: best, target: weeks };
  },
});

const prRule = (id: string, name: string, n: number, tier: BadgeTier): Rule => ({
  id, name, tier, icon: 'trophy', description: `Bate ${n} récords personales`,
  eval: ({ records }) => {
    const prs = prEvents(records);
    return { at: prs[n - 1]?.date, cur: Math.min(prs.length, n), target: n };
  },
});

const multiSport: Rule = {
  id: 'multisport', name: 'Multideporte', tier: 'silver', icon: 'compass', description: 'Entrena 3 deportes distintos en una misma semana',
  eval: ({ logs }) => {
    const wk: Record<string, Set<SportId>> = {};
    let best = 0;
    for (const l of logs) {
      const w = startOfWeek(l.date);
      (wk[w] ??= new Set()).add(l.sport);
      best = Math.max(best, wk[w].size);
      if (wk[w].size >= 3) return { at: l.date, cur: 3, target: 3 };
    }
    return { cur: best, target: 3 };
  },
};

const RULES: Rule[] = [
  countRule('first', 'Primer paso', 1, 'bronze', 'star', undefined, 'Registra tu primer entrenamiento válido'),
  countRule('ten', 'Constancia', 10, 'bronze', 'medal'),
  countRule('fifty', 'Disciplina', 50, 'silver', 'medal'),
  countRule('hundred', 'Centenario', 100, 'gold', 'medal'),
  countRule('three_hundred', 'Leyenda del esfuerzo', 300, 'platinum', 'medal'),
  streakRule('streak7', 'Semana en llamas', 7, 'silver'),
  streakRule('streak30', 'Imparable', 30, 'gold'),
  weeksRule('weeks4', 'Hábito', 4, 'bronze'),
  weeksRule('weeks12', 'Estilo de vida', 12, 'gold'),
  prRule('pr1', 'Superación', 1, 'bronze'),
  prRule('pr10', 'Cazarrécords', 10, 'silver'),
  prRule('pr50', 'Sin techo', 50, 'gold'),
  cumulative('vol10t', '10 toneladas', 10_000, 'bronze', 'dumbbell', logVolume, 'Acumula 10 t de volumen de carga'),
  cumulative('vol100t', '100 toneladas', 100_000, 'gold', 'dumbbell', logVolume, 'Acumula 100 t de volumen de carga'),
  cumulative('run50', '50 km corriendo', 50, 'bronze', 'footprints', (l) => l.run?.distanceKm ?? 0, 'Acumula 50 km de carrera'),
  cumulative('run500', '500 km corriendo', 500, 'gold', 'footprints', (l) => l.run?.distanceKm ?? 0, 'Acumula 500 km de carrera'),
  cumulative('swim10', '10 km nadando', 10_000, 'silver', 'waves', (l) => l.swim?.distanceM ?? 0, 'Acumula 10 km en el agua'),
  cumulative('bike200', '200 km en bici', 200, 'silver', 'mountain', (l) => l.cycling?.distanceKm ?? 0, 'Acumula 200 km de ciclismo'),
  cumulative('goals10', 'Goleador', 10, 'silver', 'target', (l) => l.football?.goals ?? 0, 'Marca 10 goles en partidos registrados'),
  countRule('matches10', 'Titular', 10, 'bronze', 'target', (l) => l.football?.kind === 'match', 'Registra 10 partidos'),
  cumulative('mobility300', 'Cuerpo libre', 300, 'silver', 'zap', (l) => (l.sport === 'mobility' || l.sport === 'recovery' ? l.durationMin : 0), 'Acumula 300 min de movilidad y recuperación'),
  multiSport,
];

export const computeAchievements = (allLogs: WorkoutLog[], records: RecordsResult): UnlockedAchievement[] => {
  const logs = sortLogs(allLogs.filter(isValidLog));
  return RULES.map(({ eval: ev, ...def }) => {
    const r = ev({ logs, records });
    const label = r.target >= 1000 && def.id.startsWith('vol') ? `${Math.round(r.cur / 1000)}/${r.target / 1000} t` : r.target >= 1000 ? `${(r.cur / 1000).toFixed(1)}/${r.target / 1000} km` : `${Math.floor(r.cur)}/${r.target}`;
    return { ...def, unlockedAt: r.at, progress: Math.min(1, r.cur / r.target), progressLabel: label };
  });
};
