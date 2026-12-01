import type { SportId } from '@/domain/types';

export type ChallengeMetric = 'sessions' | 'minutes' | 'active_days' | 'run_km' | 'bike_km' | 'swim_m' | 'volume' | 'mobility_min' | 'streak' | 'goals' | 'sports';

export interface ChallengeDef {
  id: string;
  name: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  days: number;
  sport?: SportId;
}

/** Retos individuales con plazo. El progreso se calcula con los entrenamientos válidos registrados desde que te unes. */
export const CHALLENGES: ChallengeDef[] = [
  { id: 'week4', name: 'Semana completa', description: '4 sesiones en 7 días', metric: 'sessions', target: 4, days: 7 },
  { id: 'streak7', name: 'Siete de siete', description: '7 días seguidos con actividad', metric: 'streak', target: 7, days: 10 },
  { id: 'active20', name: 'Mes activo', description: '20 días con actividad en 30 días', metric: 'active_days', target: 20, days: 30 },
  { id: 'min1000', name: '1.000 minutos', description: 'Acumula 1.000 minutos en 30 días', metric: 'minutes', target: 1000, days: 30 },
  { id: 'multi3', name: 'Multideporte', description: '3 deportes distintos en 7 días', metric: 'sports', target: 3, days: 7 },
  { id: 'run50', name: '50 km corriendo', description: '50 km de carrera en 30 días', metric: 'run_km', target: 50, days: 30, sport: 'running' },
  { id: 'run100', name: '100 km corriendo', description: '100 km de carrera en 30 días', metric: 'run_km', target: 100, days: 30, sport: 'running' },
  { id: 'bike200', name: '200 km en bici', description: '200 km de ciclismo en 30 días', metric: 'bike_km', target: 200, days: 30, sport: 'cycling' },
  { id: 'swim5k', name: '5 km nadando', description: '5.000 m en 30 días', metric: 'swim_m', target: 5000, days: 30, sport: 'swimming' },
  { id: 'vol10t', name: '10 toneladas', description: '10.000 kg de volumen en 14 días', metric: 'volume', target: 10000, days: 14, sport: 'gym' },
  { id: 'mob150', name: 'Movilidad diaria', description: '150 min de movilidad o recuperación en 14 días', metric: 'mobility_min', target: 150, days: 14, sport: 'mobility' },
  { id: 'goals5', name: 'Goleador del mes', description: '5 goles en partidos en 30 días', metric: 'goals', target: 5, days: 30, sport: 'football' },
];

export const challengeById = (id: string) => CHALLENGES.find((c) => c.id === id);
