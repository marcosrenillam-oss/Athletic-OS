import type { ISODate, SportId, WorkoutLog } from '@/domain/types';
import { countWorkingSets } from './metrics';
import { computeRecords, prEvents, sortLogs, type RecordsResult } from './records';
import { checkValidity } from './validity';
import { startOfWeek } from '@/utils/date';

/**
 * XP verificable:
 *  - Solo puntúan entrenamientos válidos (ver validity.ts).
 *  - Base por minutos (tope 120) × intensidad (RPE).
 *  - Bonus por trabajo real del deporte (series, km, metros…), con topes.
 *  - Bonus por récords personales (mejora frente a una marca previa).
 *  - Tope diario de 500 XP y rendimiento decreciente a partir de la 3.ª sesión del día.
 */
export const DAILY_CAP = 500;

export interface XpBreakdown {
  logId: string;
  date: ISODate;
  sport: SportId;
  base: number;
  work: number;
  records: number;
  total: number;
  valid: boolean;
  reason?: string;
}

const intensity = (rpe?: number) => (rpe ? 0.8 + (Math.min(10, Math.max(1, rpe)) - 1) * 0.06 : 1);

const workBonus = (log: WorkoutLog): number => {
  switch (log.sport) {
    case 'gym':
    case 'home':
    case 'calisthenics':
      return Math.min(countWorkingSets(log), 30) * 3;
    case 'running':
      return Math.min(200, Math.round((log.run?.distanceKm ?? 0) * 8));
    case 'swimming':
      return Math.min(200, Math.round(((log.swim?.distanceM ?? 0) / 100) * 4));
    case 'cycling':
      return Math.min(200, Math.round((log.cycling?.distanceKm ?? 0) * 2));
    case 'football': {
      const f = log.football!;
      return Math.min(60, (f.kind === 'match' ? 30 : 10) + f.goals * 10 + f.assists * 8);
    }
    default:
      return 0;
  }
};

export const computeXp = (logs: WorkoutLog[], records?: RecordsResult) => {
  const rec = records ?? computeRecords(logs);
  const prCount: Record<string, number> = {};
  for (const e of prEvents(rec)) prCount[e.logId] = (prCount[e.logId] ?? 0) + 1;

  const perDay: Record<string, { xp: number; sessions: number }> = {};
  const breakdown: XpBreakdown[] = [];
  const bySport: Partial<Record<SportId, number>> = {};
  let total = 0;

  for (const log of sortLogs(logs)) {
    const v = checkValidity(log);
    if (!v.valid) {
      breakdown.push({ logId: log.id, date: log.date, sport: log.sport, base: 0, work: 0, records: 0, total: 0, valid: false, reason: v.reason });
      continue;
    }
    const day = (perDay[log.date] ??= { xp: 0, sessions: 0 });
    day.sessions += 1;
    const base = Math.round(Math.min(log.durationMin, 120) * intensity(log.rpe));
    const work = workBonus(log);
    const records = Math.min(100, (prCount[log.id] ?? 0) * 20);
    let raw = base + work + records;
    if (day.sessions > 2) raw = Math.round(raw * 0.5);
    const granted = Math.max(0, Math.min(raw, DAILY_CAP - day.xp));
    day.xp += granted;
    total += granted;
    bySport[log.sport] = (bySport[log.sport] ?? 0) + granted;
    breakdown.push({ logId: log.id, date: log.date, sport: log.sport, base, work, records, total: granted, valid: true });
  }
  return { total, bySport, breakdown };
};

// ───────── Niveles ─────────

/** XP necesaria para pasar del nivel n al n+1. */
export const xpToNext = (level: number) => 100 + 25 * (level - 1);

export const levelFromXp = (xp: number) => {
  let level = 1;
  let remaining = xp;
  while (remaining >= xpToNext(level)) {
    remaining -= xpToNext(level);
    level += 1;
  }
  return { level, into: remaining, needed: xpToNext(level), progress: remaining / xpToNext(level) };
};

// ───────── Rangos ─────────

export interface RankDef {
  id: 'rookie' | 'intermediate' | 'advanced' | 'expert' | 'elite' | 'top' | 'legend';
  name: string;
  minLevel: number;
  minActiveWeeks: number;
  minPRs: number;
  color: string;
}

export const RANKS: RankDef[] = [
  { id: 'rookie', name: 'Principiante', minLevel: 1, minActiveWeeks: 0, minPRs: 0, color: 'var(--blue-2)' },
  { id: 'intermediate', name: 'Intermedio', minLevel: 10, minActiveWeeks: 4, minPRs: 0, color: 'var(--cyan)' },
  { id: 'advanced', name: 'Avanzado', minLevel: 25, minActiveWeeks: 12, minPRs: 5, color: 'var(--violet)' },
  { id: 'expert', name: 'Experto', minLevel: 35, minActiveWeeks: 20, minPRs: 10, color: '#e07a3f' },
  { id: 'elite', name: 'Élite', minLevel: 50, minActiveWeeks: 30, minPRs: 20, color: 'var(--gold)' },
  { id: 'top', name: 'Top', minLevel: 70, minActiveWeeks: 52, minPRs: 30, color: '#d9e2ec' },
  { id: 'legend', name: 'Leyenda', minLevel: 100, minActiveWeeks: 104, minPRs: 60, color: '#ff5a4e' },
];

/** Semana activa: al menos 2 sesiones válidas. */
export const activeWeeks = (logs: WorkoutLog[]): number => {
  const weeks: Record<string, number> = {};
  for (const l of logs) if (checkValidity(l).valid) weeks[startOfWeek(l.date)] = (weeks[startOfWeek(l.date)] ?? 0) + 1;
  return Object.values(weeks).filter((n) => n >= 2).length;
};

export const computeRank = (level: number, weeks: number, prs: number) => {
  let current = RANKS[0];
  for (const r of RANKS) if (level >= r.minLevel && weeks >= r.minActiveWeeks && prs >= r.minPRs) current = r;
  const idx = RANKS.indexOf(current);
  const next = RANKS[idx + 1];
  const requirements = next
    ? [
        { label: `Nivel ${next.minLevel}`, done: level >= next.minLevel, current: level, target: next.minLevel },
        { label: `${next.minActiveWeeks} semanas activas`, done: weeks >= next.minActiveWeeks, current: weeks, target: next.minActiveWeeks },
        ...(next.minPRs ? [{ label: `${next.minPRs} récords personales`, done: prs >= next.minPRs, current: prs, target: next.minPRs }] : []),
      ]
    : [];
  return { rank: current, next, requirements };
};
