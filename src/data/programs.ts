import type { EquipmentId, ExperienceLevel, GoalId, SportId } from '@/domain/types';

/**
 * Programas de 4 semanas. Las sesiones concretas se generan con el motor del
 * coach (planMonth) a partir de estos parámetros, adaptadas al perfil.
 */
export interface ProgramDef {
  id: string;
  name: string;
  category: 'Fuerza' | 'Hipertrofia' | 'Resistencia' | 'Velocidad' | 'Fútbol' | 'Running' | 'Natación' | 'Casa' | 'Movilidad' | 'Mixto' | 'Calistenia';
  goal: GoalId;
  level: ExperienceLevel;
  days: number[]; // días por defecto (0 = lunes)
  sports: SportId[];
  minutes: number;
  equipment: EquipmentId[];
  description: string;
  progression: string;
}

const GYM: EquipmentId[] = ['none', 'barbell', 'dumbbells', 'bench', 'machines', 'cable', 'pullup_bar'];

export const PROGRAMS: ProgramDef[] = [
  { id: 'p_fullbody_beg', name: 'Cuerpo completo para empezar', category: 'Fuerza', goal: 'strength', level: 'beginner', days: [0, 2, 4], sports: ['gym'], minutes: 45, equipment: GYM, description: 'Tres sesiones de cuerpo completo con los patrones básicos para aprender técnica y ganar fuerza.', progression: 'Progresión doble: sube repeticiones y después carga. Semana 4 de descarga.' },
  { id: 'p_strength_int', name: 'Fuerza: empuje, pierna, tirón', category: 'Fuerza', goal: 'strength', level: 'intermediate', days: [0, 2, 4], sports: ['gym'], minutes: 60, equipment: GYM, description: 'Rangos de 4–6 repeticiones en básicos con accesorios para equilibrar.', progression: 'Semana 3 añade una serie a los principales; semana 4 descarga.' },
  { id: 'p_hyp_ul', name: 'Hipertrofia torso / pierna', category: 'Hipertrofia', goal: 'hypertrophy', level: 'intermediate', days: [0, 1, 3, 4], sports: ['gym'], minutes: 60, equipment: GYM, description: 'Cuatro días alternando tren superior e inferior con 8–12 repeticiones.', progression: 'Volumen creciente hasta la semana 3 y descarga en la 4.' },
  { id: 'p_hyp_adv', name: 'Hipertrofia 5 días', category: 'Hipertrofia', goal: 'hypertrophy', level: 'advanced', days: [0, 1, 2, 4, 5], sports: ['gym'], minutes: 70, equipment: GYM, description: 'Torso, pierna, empuje, tirón y pierna para volumen alto.', progression: 'Sobrecarga en semana 3 y descarga en semana 4.' },
  { id: 'p_home_none', name: 'Casa sin material', category: 'Casa', goal: 'conditioning', level: 'beginner', days: [0, 2, 4], sports: ['home'], minutes: 30, equipment: ['none'], description: 'Sesiones de 30 minutos con tu peso corporal: fuerza, core y cardio.', progression: 'Más series y variantes más difíciles semana a semana.' },
  { id: 'p_home_db', name: 'Casa con mancuernas', category: 'Casa', goal: 'hypertrophy', level: 'intermediate', days: [0, 1, 3, 4], sports: ['home'], minutes: 40, equipment: ['none', 'dumbbells', 'bands'], description: 'Rutina dividida torso/pierna con mancuernas y bandas.', progression: 'Progresión de repeticiones con la misma carga y descarga final.' },
  { id: 'p_football', name: 'Preparación física para fútbol', category: 'Fútbol', goal: 'speed', level: 'intermediate', days: [0, 2, 4], sports: ['football', 'gym', 'football'], minutes: 50, equipment: GYM, description: 'Velocidad y agilidad combinadas con fuerza y prevención (isquios, aductores, core).', progression: 'Volumen de esprints controlado y descarga en semana 4.' },
  { id: 'p_football_season', name: 'Fútbol en temporada', category: 'Fútbol', goal: 'health', level: 'beginner', days: [1, 3], sports: ['football', 'gym'], minutes: 40, equipment: GYM, description: 'Mantenimiento de fuerza y prevención compatible con entrenamientos y partido.', progression: 'Carga estable; evita fatiga antes del partido.' },
  { id: 'p_5k', name: 'Primeros 5 km', category: 'Running', goal: 'endurance', level: 'beginner', days: [1, 3, 5], sports: ['running'], minutes: 30, equipment: ['none'], description: 'Carrera-caminata progresiva para correr 5 km de forma continua.', progression: 'Más tiempo corriendo cada semana; semana 4 más suave.' },
  { id: 'p_10k', name: 'Mejorar en 10 km', category: 'Running', goal: 'speed', level: 'intermediate', days: [1, 3, 5, 6], sports: ['running'], minutes: 50, equipment: ['none'], description: 'Series, tempo, rodajes y tirada larga para bajar tu marca.', progression: 'Volumen al alza hasta semana 3, descarga en semana 4.' },
  { id: 'p_swim', name: 'Resistencia en natación', category: 'Natación', goal: 'endurance', level: 'beginner', days: [0, 2, 4], sports: ['swimming'], minutes: 40, equipment: ['none'], description: 'Técnica y bloques continuos para nadar más metros sin parar.', progression: 'Más metros por bloque cada semana.' },
  { id: 'p_mobility', name: 'Movilidad diaria', category: 'Movilidad', goal: 'mobility', level: 'beginner', days: [0, 1, 2, 3, 4], sports: ['mobility'], minutes: 15, equipment: ['none', 'bands'], description: 'Quince minutos al día para cadera, columna, hombros y tobillos.', progression: 'Mismo volumen, más rango con el tiempo.' },
  { id: 'p_hybrid', name: 'Híbrido: fuerza y running', category: 'Mixto', goal: 'strength', level: 'intermediate', days: [0, 1, 3, 5], sports: ['gym', 'running'], minutes: 50, equipment: GYM, description: 'Fuerza en el gimnasio alternada con carrera, sin dos días duros seguidos.', progression: 'Sobrecarga en semana 3 y descarga en semana 4.' },
  { id: 'p_calis', name: 'Calistenia básica', category: 'Calistenia', goal: 'strength', level: 'beginner', days: [0, 2, 4], sports: ['calisthenics'], minutes: 45, equipment: ['none', 'pullup_bar', 'dip_station'], description: 'Dominadas, fondos, flexiones y core con progresiones.', progression: 'Pasa a la variante más difícil cuando completes el rango.' },
  { id: 'p_endurance_mix', name: 'Resistencia multideporte', category: 'Resistencia', goal: 'endurance', level: 'intermediate', days: [0, 2, 4, 6], sports: ['running', 'cycling', 'swimming', 'home'], minutes: 45, equipment: ['none'], description: 'Base aeróbica variando deportes para reducir impacto.', progression: 'Más duración cada semana y descarga final.' },
];
