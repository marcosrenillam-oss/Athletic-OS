import type { BodyTypeId, MuscleId } from '@/domain/types';
import type { Thresholds } from '@/engine/standards';

/**
 * MEMORIA DEL ANÁLISIS CORPORAL — todo predefinido, nada se genera al momento.
 *
 * 1) Medidas de referencia de la silueta frontal, relativas a la altura, por sexo.
 *    Umbrales para Principiante, Intermedio, Avanzado, Experto y Élite.
 * 2) Tipos de cuerpo: cómo se reconocen por proporciones y qué ajustes y prioridades
 *    de entrenamiento tiene cada uno.
 *
 * Basado en proporciones antropométricas habituales (anchura biacromial y bideltoidea,
 * cintura, cadera y perímetros de brazo, muslo y gemelo). Es una estimación visual: la ropa,
 * la postura, la luz o la distancia a la cámara influyen.
 */

export type PhotoMeasure = 'shoulders' | 'arm' | 'forearm' | 'thigh' | 'calf' | 'vtaper' | 'lean';

export const PHOTO_STANDARDS: Record<'male' | 'female', Record<PhotoMeasure, Thresholds>> = {
  male: {
    shoulders: [0.245, 0.26, 0.275, 0.29, 0.305], // anchura de hombros (deltoides) / altura
    arm: [0.052, 0.058, 0.064, 0.07, 0.077], // brazo / altura
    forearm: [0.044, 0.048, 0.052, 0.056, 0.061],
    thigh: [0.085, 0.092, 0.099, 0.106, 0.114],
    calf: [0.056, 0.061, 0.066, 0.071, 0.076],
    vtaper: [1.3, 1.4, 1.5, 1.6, 1.72], // hombros / cintura (proporción áurea ≈ 1,6)
    lean: [5.2, 5.7, 6.1, 6.5, 6.9], // altura / cintura: cintura más estrecha = más definición
  },
  female: {
    shoulders: [0.225, 0.235, 0.247, 0.258, 0.27],
    arm: [0.045, 0.05, 0.055, 0.06, 0.066],
    forearm: [0.038, 0.041, 0.044, 0.047, 0.05],
    thigh: [0.09, 0.096, 0.102, 0.108, 0.115],
    calf: [0.054, 0.058, 0.062, 0.066, 0.07],
    vtaper: [1.25, 1.32, 1.4, 1.48, 1.56],
    lean: [5.4, 5.9, 6.3, 6.7, 7.1],
  },
};

export const MEASURE_INFO: Record<PhotoMeasure, { name: string; muscles: MuscleId[]; hint: string }> = {
  shoulders: { name: 'Anchura de hombros', muscles: ['delts_front', 'delts_side', 'delts_rear', 'traps'], hint: 'Deltoides y trapecio dan la anchura de la parte superior.' },
  vtaper: { name: 'Forma en V (hombros / cintura)', muscles: ['lats', 'delts_side'], hint: 'Depende de espalda ancha, hombros y cintura estrecha.' },
  arm: { name: 'Brazo', muscles: ['biceps', 'triceps'], hint: 'Grosor del brazo frente a tu altura.' },
  forearm: { name: 'Antebrazo', muscles: ['forearms'], hint: 'Grosor del antebrazo.' },
  thigh: { name: 'Muslo', muscles: ['quads', 'adductors', 'hamstrings'], hint: 'Cuádriceps, aductores e isquios.' },
  calf: { name: 'Gemelo', muscles: ['calves'], hint: 'Grosor de la pantorrilla.' },
  lean: { name: 'Cintura (definición)', muscles: ['abs', 'obliques'], hint: 'Una cintura estrecha para tu altura indica menos grasa abdominal.' },
};

export interface BodyTypeInfo {
  name: string;
  description: string;
  /** Músculos a priorizar con este tipo de cuerpo. */
  priorities: MuscleId[];
  tips: string[];
  /** Ajuste previo del análisis: cuánto se descuenta el grosor de brazos y piernas por posible grasa. */
  limbCap: number;
}

export const BODY_TYPES: Record<'male' | 'female', Record<BodyTypeId, BodyTypeInfo>> = {
  male: {
    v_shape: {
      name: 'Atlético en V',
      description: 'Hombros anchos y cintura estrecha: la proporción que más se busca en el físico masculino.',
      priorities: ['quads', 'hamstrings', 'calves'],
      tips: ['Mantén la espalda y los hombros, ya están por delante.', 'No descuides las piernas: equilibran la V.', 'Cuida la cintura: es lo que más marca esta forma.'],
      limbCap: 1.5,
    },
    inverted_triangle: {
      name: 'Triángulo invertido',
      description: 'Tren superior dominante: hombros bastante más anchos que la cadera.',
      priorities: ['quads', 'glutes', 'hamstrings', 'calves'],
      tips: ['Sube el volumen de piernas (sentadilla, peso muerto rumano, zancadas).', 'Mantén el tren superior en mantenimiento unas semanas.', 'Trabaja movilidad de hombro para compensar.'],
      limbCap: 1.5,
    },
    rectangle: {
      name: 'Rectangular',
      description: 'Hombros, cintura y cadera de anchura parecida.',
      priorities: ['delts_side', 'lats', 'upper_back', 'obliques'],
      tips: ['Elevaciones laterales y dominadas o jalón para abrir la V.', 'Cintura: core y algo de déficit calórico si hay grasa.', 'Prioriza el press militar sobre el press de banca.'],
      limbCap: 1.2,
    },
    triangle: {
      name: 'Triángulo (pera)',
      description: 'Cadera y piernas más anchas que los hombros.',
      priorities: ['delts_side', 'delts_front', 'lats', 'upper_back', 'chest'],
      tips: ['Más volumen de hombro y espalda: laterales, remo, dominadas.', 'Piernas en mantenimiento.', 'El cardio ayuda si hay grasa en cadera y abdomen.'],
      limbCap: 1.0,
    },
    oval: {
      name: 'Redondeado',
      description: 'La cintura es la zona más ancha: suele indicar más grasa abdominal.',
      priorities: ['abs', 'obliques', 'quads', 'glutes'],
      tips: ['Combina fuerza de cuerpo completo con cardio (running, bici, natación).', 'Prioriza ejercicios grandes: sentadilla, peso muerto, remo.', 'La alimentación cuenta más que el ejercicio para reducir cintura.'],
      limbCap: 0.6,
    },
    hourglass: {
      name: 'Reloj de arena',
      description: 'Hombros y cadera parecidos con cintura estrecha.',
      priorities: ['delts_side', 'lats'],
      tips: ['Buena base: trabaja hombro y espalda para marcar la V.'],
      limbCap: 1.5,
    },
  },
  female: {
    hourglass: {
      name: 'Reloj de arena',
      description: 'Hombros y cadera equilibrados con cintura marcada.',
      priorities: ['glutes', 'delts_side', 'upper_back'],
      tips: ['Mantén el equilibrio trabajando tren superior e inferior por igual.', 'Glúteo y hombro realzan la forma.', 'Core para mantener la cintura.'],
      limbCap: 1.5,
    },
    triangle: {
      name: 'Triángulo (pera)',
      description: 'Cadera más ancha que los hombros.',
      priorities: ['delts_side', 'delts_front', 'lats', 'upper_back'],
      tips: ['Más volumen de hombro y espalda para equilibrar la cadera.', 'Piernas con fuerza, sin exceso de volumen.', 'Cardio regular si hay grasa en cadera y muslos.'],
      limbCap: 1.0,
    },
    inverted_triangle: {
      name: 'Triángulo invertido',
      description: 'Hombros más anchos que la cadera.',
      priorities: ['glutes', 'quads', 'hamstrings', 'adductors'],
      tips: ['Prioriza glúteo y pierna: hip thrust, sentadilla, zancadas.', 'Hombro en mantenimiento.', 'Trabaja la movilidad de cadera.'],
      limbCap: 1.5,
    },
    rectangle: {
      name: 'Rectangular',
      description: 'Hombros, cintura y cadera de anchura parecida.',
      priorities: ['glutes', 'obliques', 'delts_side'],
      tips: ['Glúteo y hombro para crear curvas.', 'Core y oblicuos para marcar cintura.', 'Combina fuerza y algo de cardio.'],
      limbCap: 1.2,
    },
    oval: {
      name: 'Redondeado',
      description: 'La cintura es la zona más ancha.',
      priorities: ['abs', 'obliques', 'glutes', 'quads'],
      tips: ['Fuerza de cuerpo completo 3 días y cardio 2–3 días.', 'Prioriza ejercicios grandes.', 'La alimentación es clave para reducir cintura.'],
      limbCap: 0.6,
    },
    v_shape: {
      name: 'Atlética en V',
      description: 'Hombros anchos y cintura estrecha.',
      priorities: ['glutes', 'quads'],
      tips: ['Equilibra con glúteo y pierna.'],
      limbCap: 1.5,
    },
  },
};
