import { useNavigate } from 'react-router-dom';
import type { PlannedSession, Routine, SessionPlan } from '@/domain/types';
import { useStore } from '@/store/store';
import { sportById } from '@/data/catalog';
import { confirmAction } from '@/ui/ui';

/** Arranca una sesión desde una planificación, rutina o propuesta del coach. */
export const useStartPlan = () => {
  const nav = useNavigate();
  return async (p: PlannedSession) => {
    const s = useStore.getState();
    const def = sportById(p.sport);
    if (!def.setBased || p.isMatch) {
      nav(`/train/log/${p.sport}?plan=${p.id}`);
      return;
    }
    if (s.active && !(await confirmAction('Ya hay una sesión en curso', { detail: 'Si continúas, se descartará la sesión actual sin guardar.', danger: true, ok: 'Descartar y empezar' }))) return;
    const routine = p.routineId ? s.routines.find((r) => r.id === p.routineId) : undefined;
    s.startSession({ sport: p.sport, title: p.title, template: routine?.exercises ?? p.plan?.exercises ?? [], plannedId: p.id, routineId: p.routineId });
    nav('/train/session');
  };
};

export const useStartTemplate = () => {
  const nav = useNavigate();
  return async (opts: { plan?: SessionPlan; routine?: Routine; title?: string; sport?: SessionPlan['sport'] }) => {
    const s = useStore.getState();
    const sport = opts.plan?.sport ?? opts.routine?.sport ?? opts.sport ?? 'gym';
    if (!sportById(sport).setBased) {
      nav(`/train/log/${sport}`, { state: { plan: opts.plan } });
      return;
    }
    if (s.active && !(await confirmAction('Ya hay una sesión en curso', { detail: 'Si continúas, se descartará la sesión actual sin guardar.', danger: true, ok: 'Descartar y empezar' }))) return;
    s.startSession({
      sport,
      title: opts.plan?.title ?? opts.routine?.name ?? opts.title ?? 'Entrenamiento libre',
      template: opts.plan?.exercises ?? opts.routine?.exercises ?? [],
      routineId: opts.routine?.id,
    });
    nav('/train/session');
  };
};
