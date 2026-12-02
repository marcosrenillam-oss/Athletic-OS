import type {
  EquipmentId,
  ExperienceLevel,
  FootballFocus,
  GoalId,
  MovementPattern,
  MuscleId,
  MuscleRankId,
  RunType,
  SportId,
  SwimStroke,
  TrainingPlace,
} from '@/domain/types';

export interface SportDef {
  id: SportId;
  name: string;
  short: string;
  color: string; // var css
  icon: string; // nombre de icono lucide (resuelto en components/SportIcon)
  /** El registro usa series de ejercicios (gym-like) */
  setBased: boolean;
  description: string;
}

export const SPORTS: SportDef[] = [
  { id: 'gym', name: 'Gimnasio', short: 'Gym', color: 'var(--blue)', icon: 'dumbbell', setBased: true, description: 'Fuerza e hipertrofia con series, cargas y RPE.' },
  { id: 'home', name: 'En casa', short: 'Casa', color: 'var(--cyan)', icon: 'home', setBased: true, description: 'Sesiones adaptadas a tu material y tu tiempo.' },
  { id: 'football', name: 'Fútbol', short: 'Fútbol', color: 'var(--lime)', icon: 'football', setBased: false, description: 'Partidos, entrenamientos y estadísticas.' },
  { id: 'running', name: 'Running', short: 'Run', color: 'var(--orange)', icon: 'running', setBased: false, description: 'Rodajes, series, tiradas largas y ritmos.' },
  { id: 'swimming', name: 'Natación', short: 'Swim', color: 'var(--cyan)', icon: 'waves', setBased: false, description: 'Distancia, estilos, series y ritmo /100 m.' },
  { id: 'calisthenics', name: 'Calistenia', short: 'Calis', color: 'var(--violet)', icon: 'pullup', setBased: true, description: 'Dominio del peso corporal y progresiones.' },
  { id: 'cycling', name: 'Ciclismo', short: 'Bici', color: 'var(--gold)', icon: 'bike', setBased: false, description: 'Rutas, rodillo y desnivel.' },
  { id: 'mobility', name: 'Movilidad', short: 'Movil.', color: 'var(--violet)', icon: 'stretch', setBased: false, description: 'Rango de movimiento, estiramientos y yoga.' },
  { id: 'recovery', name: 'Recuperación', short: 'Recup.', color: 'var(--muted)', icon: 'leaf', setBased: false, description: 'Paseos suaves, foam roller y descarga.' },
  { id: 'other', name: 'Otro deporte', short: 'Otro', color: 'var(--muted)', icon: 'trophy', setBased: false, description: 'Pádel, tenis, escalada, baloncesto…' },
];

export const sportById = (id: SportId) => SPORTS.find((s) => s.id === id)!;

export interface MuscleDef {
  id: MuscleId;
  name: string;
  group: 'Pecho' | 'Hombros' | 'Brazos' | 'Core' | 'Espalda' | 'Piernas';
  view: 'front' | 'back' | 'both';
  /** Series efectivas semanales orientativas (rango de mantenimiento → alto). */
  weeklySets: [number, number];
}

export const MUSCLES: MuscleDef[] = [
  { id: 'chest', name: 'Pectoral', group: 'Pecho', view: 'front', weeklySets: [6, 18] },
  { id: 'delts_front', name: 'Deltoides anterior', group: 'Hombros', view: 'front', weeklySets: [4, 12] },
  { id: 'delts_side', name: 'Deltoides lateral', group: 'Hombros', view: 'both', weeklySets: [6, 18] },
  { id: 'delts_rear', name: 'Deltoides posterior', group: 'Hombros', view: 'back', weeklySets: [4, 14] },
  { id: 'biceps', name: 'Bíceps', group: 'Brazos', view: 'front', weeklySets: [4, 16] },
  { id: 'triceps', name: 'Tríceps', group: 'Brazos', view: 'back', weeklySets: [4, 16] },
  { id: 'forearms', name: 'Antebrazos', group: 'Brazos', view: 'both', weeklySets: [2, 10] },
  { id: 'abs', name: 'Abdomen', group: 'Core', view: 'front', weeklySets: [4, 16] },
  { id: 'obliques', name: 'Oblicuos', group: 'Core', view: 'front', weeklySets: [2, 12] },
  { id: 'traps', name: 'Trapecio', group: 'Espalda', view: 'both', weeklySets: [4, 14] },
  { id: 'lats', name: 'Dorsal ancho', group: 'Espalda', view: 'back', weeklySets: [6, 18] },
  { id: 'upper_back', name: 'Espalda alta', group: 'Espalda', view: 'back', weeklySets: [6, 18] },
  { id: 'lower_back', name: 'Lumbar', group: 'Espalda', view: 'back', weeklySets: [2, 10] },
  { id: 'glutes', name: 'Glúteos', group: 'Piernas', view: 'back', weeklySets: [6, 18] },
  { id: 'quads', name: 'Cuádriceps', group: 'Piernas', view: 'front', weeklySets: [6, 18] },
  { id: 'hamstrings', name: 'Isquiotibiales', group: 'Piernas', view: 'back', weeklySets: [4, 14] },
  { id: 'adductors', name: 'Aductores', group: 'Piernas', view: 'front', weeklySets: [2, 10] },
  { id: 'calves', name: 'Gemelos', group: 'Piernas', view: 'both', weeklySets: [4, 14] },
];

export const muscleById = (id: MuscleId) => MUSCLES.find((m) => m.id === id)!;
export const MUSCLE_GROUPS = ['Pecho', 'Espalda', 'Hombros', 'Brazos', 'Core', 'Piernas'] as const;

export const EQUIPMENT: { id: EquipmentId; name: string }[] = [
  { id: 'none', name: 'Sin material' },
  { id: 'dumbbells', name: 'Mancuernas' },
  { id: 'barbell', name: 'Barra' },
  { id: 'kettlebell', name: 'Kettlebell' },
  { id: 'bands', name: 'Bandas elásticas' },
  { id: 'bench', name: 'Banco' },
  { id: 'pullup_bar', name: 'Barra de dominadas' },
  { id: 'machines', name: 'Máquinas' },
  { id: 'cable', name: 'Poleas' },
  { id: 'box', name: 'Cajón / step' },
  { id: 'mat', name: 'Esterilla' },
  { id: 'jump_rope', name: 'Comba' },
  { id: 'trx', name: 'TRX / anillas' },
  { id: 'dip_station', name: 'Paralelas' },
  { id: 'cones', name: 'Conos' },
  { id: 'ball', name: 'Balón' },
];
export const equipmentName = (id: EquipmentId) => EQUIPMENT.find((e) => e.id === id)?.name ?? id;

export const GOALS: { id: GoalId; name: string; hint: string }[] = [
  { id: 'strength', name: 'Fuerza', hint: 'Mover más carga' },
  { id: 'hypertrophy', name: 'Hipertrofia', hint: 'Ganar masa muscular' },
  { id: 'endurance', name: 'Resistencia', hint: 'Aguantar más tiempo' },
  { id: 'cardio', name: 'Cardio', hint: 'Capacidad aeróbica' },
  { id: 'core', name: 'Core', hint: 'Estabilidad del tronco' },
  { id: 'mobility', name: 'Movilidad', hint: 'Rango y control articular' },
  { id: 'conditioning', name: 'Condición física', hint: 'Forma general' },
  { id: 'speed', name: 'Velocidad', hint: 'Sprint y aceleración' },
  { id: 'power', name: 'Potencia', hint: 'Saltos y explosividad' },
  { id: 'fat_loss', name: 'Perder grasa', hint: 'Gasto y constancia' },
  { id: 'health', name: 'Salud y bienestar', hint: 'Moverte mejor' },
];
export const goalName = (id: GoalId) => GOALS.find((g) => g.id === id)?.name ?? id;

export const LEVELS: { id: ExperienceLevel; name: string; hint: string }[] = [
  { id: 'beginner', name: 'Principiante', hint: 'Menos de 1 año entrenando con constancia' },
  { id: 'intermediate', name: 'Intermedio', hint: '1–3 años, técnica asentada' },
  { id: 'advanced', name: 'Avanzado', hint: 'Más de 3 años, cargas altas' },
];

export const PLACES: { id: TrainingPlace; name: string }[] = [
  { id: 'gym', name: 'Gimnasio' },
  { id: 'home', name: 'Casa' },
  { id: 'outdoor', name: 'Exterior' },
  { id: 'mixed', name: 'Mixto' },
];

export const PATTERN_NAMES: Record<MovementPattern, string> = {
  squat: 'Sentadilla',
  hinge: 'Bisagra de cadera',
  lunge: 'Zancada / unilateral',
  push_horizontal: 'Empuje horizontal',
  push_vertical: 'Empuje vertical',
  pull_horizontal: 'Tirón horizontal',
  pull_vertical: 'Tirón vertical',
  elbow_flexion: 'Flexión de codo',
  elbow_extension: 'Extensión de codo',
  shoulder_raise: 'Elevaciones de hombro',
  core_anti_extension: 'Core antiextensión',
  core_rotation: 'Core rotación',
  core_flexion: 'Core flexión',
  hip_extension: 'Extensión de cadera',
  knee_flexion: 'Flexión de rodilla',
  knee_extension: 'Extensión de rodilla',
  hip_adduction: 'Aducción de cadera',
  calf: 'Gemelo',
  carry: 'Acarreo',
  plyometric: 'Pliometría',
  sprint: 'Sprint',
  agility: 'Agilidad',
  cardio: 'Cardio',
  mobility: 'Movilidad',
  stretch: 'Estiramiento',
};

export const RUN_TYPES: { id: RunType; name: string }[] = [
  { id: 'easy', name: 'Rodaje suave' },
  { id: 'long', name: 'Tirada larga' },
  { id: 'tempo', name: 'Tempo / umbral' },
  { id: 'intervals', name: 'Series' },
  { id: 'fartlek', name: 'Fartlek' },
  { id: 'race', name: 'Carrera / test' },
  { id: 'recovery', name: 'Regenerativo' },
];

export const SWIM_STROKES: { id: SwimStroke; name: string }[] = [
  { id: 'freestyle', name: 'Crol' },
  { id: 'backstroke', name: 'Espalda' },
  { id: 'breaststroke', name: 'Braza' },
  { id: 'butterfly', name: 'Mariposa' },
  { id: 'medley', name: 'Estilos' },
  { id: 'mixed', name: 'Mixto' },
];

export const FOOTBALL_FOCUS: { id: FootballFocus; name: string }[] = [
  { id: 'technique', name: 'Técnica' },
  { id: 'speed', name: 'Velocidad' },
  { id: 'acceleration', name: 'Aceleración' },
  { id: 'endurance', name: 'Resistencia' },
  { id: 'agility', name: 'Agilidad' },
  { id: 'cod', name: 'Cambios de dirección' },
  { id: 'strength', name: 'Fuerza específica' },
  { id: 'jumps', name: 'Saltos' },
  { id: 'prevention', name: 'Prevención' },
  { id: 'tactics', name: 'Táctica' },
];

/** Colores de los niveles musculares (personalizables en Ajustes). */
export const DEFAULT_RANK_COLORS: Record<MuscleRankId, string> = {
  none: '#4b5161',
  novice: '#8d95a8',
  beginner: '#d08a52',
  intermediate: '#a9bdd6',
  advanced: '#f2c14e',
  expert: '#2fd4b9',
  elite: '#b46dff',
};

export const MUSCLE_RANK_NAMES: Record<MuscleRankId, string> = {
  none: 'Sin medir',
  novice: 'Novato',
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
  expert: 'Experto',
  elite: 'Élite',
};

export const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const WEEKDAYS_LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
