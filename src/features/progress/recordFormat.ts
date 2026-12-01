import type { RecordUnit } from '@/engine/records';
import { fmtDuration, fmtNumber, fmtPace } from '@/utils/format';

export const fmtRecord = (v: number, unit: RecordUnit): string => {
  switch (unit) {
    case 'kg':
      return `${fmtNumber(v, 1)} kg`;
    case 'reps':
      return `${v} reps`;
    case 's':
      return fmtDuration(v);
    case 'km':
      return `${fmtNumber(v, 2)} km`;
    case 'm':
      return `${fmtNumber(v)} m`;
    case 'pace_km':
      return fmtPace(v);
    case 'pace_100m':
      return fmtPace(v, '/100m');
    case 'kmh':
      return `${fmtNumber(v, 1)} km/h`;
    case 'goals':
      return `${v} ${v === 1 ? 'gol' : 'goles'}`;
    case 'assists':
      return `${v} asist.`;
  }
};
