import { useMemo } from 'react';
import type { WorkoutLog } from '@/domain/types';
import { computeRecords, prEvents, type RecordsResult } from '@/engine/records';
import { activeWeeks, computeRank, computeXp, levelFromXp } from '@/engine/xp';
import { computeAchievements } from '@/engine/achievements';
import { useStore } from './store';

export interface Derived {
  records: RecordsResult;
  prCount: number;
  xp: ReturnType<typeof computeXp>;
  level: ReturnType<typeof levelFromXp>;
  rank: ReturnType<typeof computeRank>;
  activeWeeks: number;
  achievements: ReturnType<typeof computeAchievements>;
}

let cacheKey: WorkoutLog[] | null = null;
let cacheVal: Derived | null = null;

/** Cálculo derivado del historial, cacheado por identidad del array de registros. */
export const derive = (logs: WorkoutLog[]): Derived => {
  if (cacheKey === logs && cacheVal) return cacheVal;
  const records = computeRecords(logs);
  const prCount = prEvents(records).length;
  const xp = computeXp(logs, records);
  const level = levelFromXp(xp.total);
  const weeks = activeWeeks(logs);
  const rank = computeRank(level.level, weeks, prCount);
  const achievements = computeAchievements(logs, records);
  cacheKey = logs;
  cacheVal = { records, prCount, xp, level, rank, activeWeeks: weeks, achievements };
  return cacheVal;
};

export const useDerived = () => {
  const logs = useStore((s) => s.logs);
  return useMemo(() => derive(logs), [logs]);
};
