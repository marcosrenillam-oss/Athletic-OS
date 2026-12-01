import type { ISODate, RecoveryLog, WorkoutLog } from '@/domain/types';
import { addDays, today } from '@/utils/date';
import { sessionLoad } from './metrics';
import { isValidLog } from './validity';

/**
 * Control de carga basado en sRPE (minutos × esfuerzo percibido).
 * Ratio agudo:crónico = carga de 7 días / media semanal de 28 días.
 * Es una herramienta orientativa, no un diagnóstico.
 */
export interface LoadStatus {
  acute: number;
  chronic: number;
  ratio: number | null;
  zone: 'insufficient' | 'low' | 'optimal' | 'high' | 'very_high';
  label: string;
  advice: string;
  readiness: number | null; // 0–100 a partir del registro de recuperación
  hardDaysLast3: number;
  dailyLoads: { date: ISODate; load: number }[];
}

const loadBetween = (logs: WorkoutLog[], from: ISODate, to: ISODate) =>
  logs.filter((l) => l.date >= from && l.date <= to && isValidLog(l)).reduce((s, l) => s + sessionLoad(l), 0);

export const readinessScore = (r?: RecoveryLog): number | null => {
  if (!r) return null;
  const parts: number[] = [];
  if (r.sleepHours !== undefined) parts.push(Math.min(1, Math.max(0, (r.sleepHours - 4) / 4))); // 4h→0, 8h→1
  if (r.sleepQuality) parts.push((r.sleepQuality - 1) / 4);
  if (r.fatigue) parts.push((5 - r.fatigue) / 4);
  if (r.soreness) parts.push((5 - r.soreness) / 4);
  if (r.mood) parts.push((r.mood - 1) / 4);
  if (!parts.length) return null;
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
};

export const loadStatus = (logs: WorkoutLog[], recovery: RecoveryLog[], ref: ISODate = today()): LoadStatus => {
  const acute = loadBetween(logs, addDays(ref, -6), ref);
  const chronic28 = loadBetween(logs, addDays(ref, -27), ref);
  const chronic = Math.round(chronic28 / 4);
  const firstLog = logs.filter(isValidLog).map((l) => l.date).sort()[0];
  const history = firstLog ? Math.round((new Date(ref).getTime() - new Date(firstLog).getTime()) / 86_400_000) : 0;

  const dailyLoads = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(ref, i - 13);
    return { date: d, load: loadBetween(logs, d, d) };
  });
  const hardDaysLast3 = logs.filter((l) => l.date >= addDays(ref, -2) && l.date <= ref && isValidLog(l) && (l.rpe ?? 5) >= 8).length;
  const todayRec = recovery.find((r) => r.date === ref) ?? recovery.find((r) => r.date === addDays(ref, -1));
  const readiness = readinessScore(todayRec);

  let zone: LoadStatus['zone'];
  let ratio: number | null = null;
  if (history < 14 || chronic === 0) zone = 'insufficient';
  else {
    ratio = Math.round((acute / chronic) * 100) / 100;
    zone = ratio < 0.8 ? 'low' : ratio <= 1.3 ? 'optimal' : ratio <= 1.5 ? 'high' : 'very_high';
  }

  const labels: Record<LoadStatus['zone'], [string, string]> = {
    insufficient: ['Calibrando', 'Necesitamos ~2 semanas de registros para estimar tu carga habitual.'],
    low: ['Carga baja', 'Esta semana vas por debajo de tu media. Buen momento para una sesión exigente.'],
    optimal: ['Carga equilibrada', 'Tu carga reciente está en línea con lo que tu cuerpo está acostumbrado.'],
    high: ['Carga alta', 'Has subido la carga respecto a tu media. Prioriza calidad y alterna con sesiones suaves.'],
    very_high: ['Carga muy alta', 'Pico de carga claro. Recomendable un día suave o de descanso.'],
  };
  let [label, advice] = labels[zone];
  if (readiness !== null && readiness < 40) advice = 'Tu registro de hoy indica poca recuperación. Opta por movilidad o una sesión suave.';
  else if (hardDaysLast3 >= 2) advice = 'Llevas dos o más sesiones intensas en 3 días. Intercala un día suave.';
  return { acute, chronic, ratio, zone, label, advice, readiness, hardDaysLast3, dailyLoads };
};

/** ¿Conviene limitar la intensidad de la próxima sesión? */
export const shouldGoEasy = (s: LoadStatus) =>
  s.zone === 'very_high' || s.hardDaysLast3 >= 2 || (s.readiness !== null && s.readiness < 40);
