import type { ISODate, WorkoutLog } from '@/domain/types';
import type { ChallengeDef } from '@/data/challenges';
import { addDays, diffDays, today } from '@/utils/date';
import { logVolume } from './metrics';
import { isValidLog } from './validity';

export interface ChallengeProgress {
  current: number;
  target: number;
  ratio: number;
  endsOn: ISODate;
  daysLeft: number;
  status: 'active' | 'completed' | 'expired';
  completedOn?: ISODate;
}

/** Progreso de un reto desde la fecha de inicio, con la fecha en que se completó. */
export const challengeProgress = (def: ChallengeDef, joinedAt: ISODate, logs: WorkoutLog[], ref: ISODate = today()): ChallengeProgress => {
  const endsOn = addDays(joinedAt, def.days - 1);
  const window = logs.filter((l) => isValidLog(l) && l.date >= joinedAt && l.date <= endsOn).sort((a, b) => a.date.localeCompare(b.date) || a.startedAt.localeCompare(b.startedAt));
  let acc = 0;
  let completedOn: ISODate | undefined;
  const days = new Set<string>();
  const sports = new Set<string>();
  let run = 0;
  let prev: string | null = null;
  for (const l of window) {
    switch (def.metric) {
      case 'sessions': acc += 1; break;
      case 'minutes': acc += l.durationMin; break;
      case 'active_days': days.add(l.date); acc = days.size; break;
      case 'run_km': acc += l.run?.distanceKm ?? 0; break;
      case 'bike_km': acc += l.cycling?.distanceKm ?? 0; break;
      case 'swim_m': acc += l.swim?.distanceM ?? 0; break;
      case 'volume': acc += logVolume(l); break;
      case 'mobility_min': acc += l.sport === 'mobility' || l.sport === 'recovery' ? l.durationMin : 0; break;
      case 'goals': acc += l.football?.kind === 'match' ? l.football.goals : 0; break;
      case 'sports': sports.add(l.sport); acc = sports.size; break;
      case 'streak':
        if (prev !== l.date) {
          run = prev && diffDays(l.date, prev) === 1 ? run + 1 : 1;
          prev = l.date;
        }
        acc = Math.max(acc, run);
        break;
    }
    if (!completedOn && acc >= def.target) completedOn = l.date;
  }
  const status = completedOn ? 'completed' : ref > endsOn ? 'expired' : 'active';
  return { current: Math.round(acc * 10) / 10, target: def.target, ratio: Math.min(1, acc / def.target), endsOn, daysLeft: Math.max(0, diffDays(endsOn, ref) + 1), status, completedOn };
};
