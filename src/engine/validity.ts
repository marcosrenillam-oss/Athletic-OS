import type { WorkoutLog } from '@/domain/types';
import { countWorkingSets } from './metrics';

/**
 * Reglas de validez: un entrenamiento solo cuenta para XP, rachas y rangos
 * si contiene actividad significativa y verificable.
 */
export interface Validity {
  valid: boolean;
  reason?: string;
}

const MAX_MIN = 360;

export const checkValidity = (log: WorkoutLog): Validity => {
  if (log.durationMin <= 0) return { valid: false, reason: 'Duración vacía' };
  if (log.durationMin > MAX_MIN) return { valid: false, reason: 'Duración superior a 6 h' };

  switch (log.sport) {
    case 'gym':
    case 'home':
    case 'calisthenics': {
      const sets = countWorkingSets(log);
      if (sets < 3) return { valid: false, reason: 'Menos de 3 series efectivas completadas' };
      return { valid: true };
    }
    case 'running': {
      const r = log.run;
      if (!r || (r.distanceKm < 1 && log.durationMin < 10)) return { valid: false, reason: 'Menos de 1 km y 10 min' };
      // Ritmo físicamente plausible: entre 2:30 y 20:00 min/km
      if (r.distanceKm > 0 && r.durationSec > 0) {
        const pace = r.durationSec / r.distanceKm;
        if (pace < 150 || pace > 1200) return { valid: false, reason: 'Ritmo no plausible' };
      }
      return { valid: true };
    }
    case 'swimming': {
      const s = log.swim;
      if (!s || (s.distanceM < 200 && log.durationMin < 10)) return { valid: false, reason: 'Menos de 200 m y 10 min' };
      if (s.distanceM > 0 && s.durationSec > 0) {
        const pace100 = s.durationSec / (s.distanceM / 100);
        if (pace100 < 45 || pace100 > 600) return { valid: false, reason: 'Ritmo no plausible' };
      }
      return { valid: true };
    }
    case 'cycling': {
      const c = log.cycling;
      if (!c || (c.distanceKm < 3 && log.durationMin < 15)) return { valid: false, reason: 'Menos de 3 km y 15 min' };
      if (c.distanceKm > 0 && c.durationSec > 0 && c.distanceKm / (c.durationSec / 3600) > 70)
        return { valid: false, reason: 'Velocidad media no plausible' };
      return { valid: true };
    }
    case 'football': {
      const f = log.football;
      if (!f || f.minutes < 15) return { valid: false, reason: 'Menos de 15 minutos' };
      return { valid: true };
    }
    case 'mobility':
    case 'recovery':
      return log.durationMin >= 10 ? { valid: true } : { valid: false, reason: 'Menos de 10 minutos' };
    case 'other':
      return log.durationMin >= 15 ? { valid: true } : { valid: false, reason: 'Menos de 15 minutos' };
  }
};

export const isValidLog = (log: WorkoutLog) => checkValidity(log).valid;
