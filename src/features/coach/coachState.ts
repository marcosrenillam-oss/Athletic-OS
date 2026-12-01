import { create } from 'zustand';
import type { CoachRequest, SessionOption } from '@/engine/generator';
import type { ParsedIntent, PlanInput } from '@/engine/planner';

export interface ChatMsg {
  from: 'coach' | 'user';
  text: string;
  chips?: string[];
}

interface CoachState {
  messages: ChatMsg[];
  intent: ParsedIntent | null;
  request: CoachRequest | null;
  planInput: (PlanInput & { kind: 'week' | 'month' }) | null;
  options: SessionOption[] | null; // opciones editadas por el usuario
  set: (p: Partial<CoachState>) => void;
}

/** Estado temporal de la conversación con el coach (no se persiste). */
export const useCoach = create<CoachState>((set) => ({
  messages: [],
  intent: null,
  request: null,
  planInput: null,
  options: null,
  set: (p) => set(p),
}));
