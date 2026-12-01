import { useNavigate } from 'react-router-dom';
import { BookOpen, CalendarDays, ChevronRight, History, ListChecks, Play, Timer } from 'lucide-react';
import type { SportId } from '@/domain/types';
import { useStore } from '@/store/store';
import { SPORTS } from '@/data/catalog';
import { SportBadge } from '@/components/SportIcon';
import { cssVar, SectionHead } from '@/ui/ui';
import { relativeDay, today } from '@/utils/date';
import { useStartPlan, useStartTemplate } from './useStartPlan';

export const TrainHub = () => {
  const nav = useNavigate();
  const routines = useStore((s) => s.routines);
  const plans = useStore((s) => s.plans);
  const profile = useStore((s) => s.profile)!;
  const startPlan = useStartPlan();
  const startTpl = useStartTemplate();
  const upcoming = plans.filter((p) => p.status === 'planned' && p.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);

  // Los deportes del usuario primero
  const sports = [...SPORTS].sort((a, b) => Number(profile.sports.includes(b.id)) - Number(profile.sports.includes(a.id)));

  const openSport = (id: SportId) => {
    if (id === 'home') nav('/train/home');
    else if (id === 'gym' || id === 'calisthenics') void startTpl({ sport: id, title: id === 'gym' ? 'Entrenamiento de gimnasio' : 'Calistenia' });
    else nav(`/train/log/${id}`);
  };

  return (
    <div className="screen">
      <div className="topbar">
        <div className="title">
          <h1 className="h1">Entrenar</h1>
        </div>
        <button className="icon-btn" aria-label="Temporizador" onClick={() => nav('/train/timer')}>
          <Timer size={18} />
        </button>
      </div>

      <button className="card hero tap" onClick={() => startTpl({ sport: 'gym', title: 'Entrenamiento libre' })}>
        <div className="row">
          <div className="grow">
            <div className="eyebrow">Inicio rápido</div>
            <div className="display mt-8" style={{ fontSize: 30, textTransform: 'uppercase' }}>
              Entrenamiento libre
            </div>
            <div className="small muted mt-4">Añade ejercicios sobre la marcha</div>
          </div>
          <div className="ico lg" style={{ background: 'var(--lime)', color: '#0b0e15' }}>
            <Play size={22} fill="#0b0e15" />
          </div>
        </div>
      </button>

      {upcoming.length > 0 && (
        <div className="section">
          <SectionHead title="Planificado" action="Calendario" to="/coach/calendar" />
          <div className="list">
            {upcoming.map((p) => (
              <button key={p.id} className="list-row" onClick={() => startPlan(p)}>
                <SportBadge sport={p.sport} />
                <div className="grow">
                  <div className="bold small ellipsis">{p.title}</div>
                  <div className="tiny muted">
                    {relativeDay(p.date)} · {p.isMatch ? 'Partido' : `${p.minutes} min`}
                  </div>
                </div>
                <Play size={16} className="chev" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="section">
        <SectionHead title="Deportes" />
        <div className="grid-2">
          {sports.map((s) => (
            <button key={s.id} className="card tap tight" onClick={() => openSport(s.id)} style={profile.sports.includes(s.id) ? cssVar({ c: s.color }) : undefined}>
              <div className="row">
                <SportBadge sport={s.id} />
                <div className="grow">
                  <div className="bold small">{s.name}</div>
                  <div className="tiny muted ellipsis">{s.setBased ? 'Series y cargas' : 'Registro específico'}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <SectionHead title="Rutinas" action={routines.length ? 'Ver todas' : 'Crear'} to="/train/routines" />
        {routines.length === 0 ? (
          <button className="card tap row" onClick={() => nav('/train/routines/new')}>
            <div className="ico" style={cssVar({ c: 'var(--violet)' })}>
              <ListChecks size={18} />
            </div>
            <div className="grow">
              <div className="bold small">Crea tu primera rutina</div>
              <div className="tiny muted">O guarda una sesión al terminarla</div>
            </div>
            <ChevronRight size={18} className="muted" />
          </button>
        ) : (
          <div className="list">
            {routines.slice(0, 4).map((r) => (
              <div key={r.id} className="list-row">
                <button className="grow" style={{ textAlign: 'left' }} onClick={() => nav(`/train/routines/${r.id}`)}>
                  <div className="bold small">{r.name}</div>
                  <div className="tiny muted">{r.exercises.length} ejercicios</div>
                </button>
                <button className="btn sm primary" onClick={() => startTpl({ routine: r })}>
                  <Play size={14} /> Empezar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="section grid-3">
        {[
          { icon: BookOpen, label: 'Biblioteca', to: '/train/library', c: 'var(--blue)' },
          { icon: History, label: 'Historial', to: '/train/history', c: 'var(--cyan)' },
          { icon: CalendarDays, label: 'Calendario', to: '/coach/calendar', c: 'var(--violet)' },
        ].map(({ icon: Icon, label, to, c }) => (
          <button key={to} className="card tap tight center" onClick={() => nav(to)}>
            <div className="ico" style={{ ...cssVar({ c }), margin: '0 auto 8px' }}>
              <Icon size={18} />
            </div>
            <div className="small bold">{label}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
