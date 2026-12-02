import type { UserProfile } from './types';

/**
 * Silueta del usuario: se deduce del sexo indicado al crear el perfil.
 * Solo si eligió "Prefiero no decir" se usa la silueta de su avatar.
 */
export const bodyOf = (p?: UserProfile | null): 'male' | 'female' =>
  p?.sex === 'male' || p?.sex === 'female' ? p.sex : p?.avatar.body ?? 'female';
