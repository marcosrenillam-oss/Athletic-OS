import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, BookmarkPlus, CalendarPlus, Minus, Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import type { SessionPlan } from '@/domain/types';
import { useStore } from '@/store/store';
import { estimateMinutes, generateOptions, type SessionOption } from '@/engine/generator';
import { exerciseName } from '@/engine/exerciseLookup';
import { goalName, sportById } from '@/data/catalog';
import { ExercisePicker } from '@/components/ExercisePicker';
import { SportBadge } from '@/components/SportIcon';
import { cssVar, Field, Sheet, toast, TopBar } from '@/ui/ui';
import { today } from '@/utils/date';
import { useStartTemplate } from '@/features/train/useStartPlan';
import { useCoach } from './coachState';

const INTENSITY = { low: ['Suave', 'var(--green)'], moderate: ['Moderada', 'var(--gold)'], high: ['Alta', 'var(--orange)'] } as const;

export const PlanCard = ({ plan, children }: { plan: SessionPlan; children?: React.ReactNode }) => {
  const [label, color] = INTENSITY[plan.intensity];
  return (
    <div className="card">
      <div className="row">
        <SportBadge sport={plan.sport} />
        <div className="grow">
          <div className="h3">{plan.title}</div>
          <div className="tiny muted">
            {sportById(plan.sport).name} · {goalName(plan.goal)} · ~{plan.minutes} min
          </div>
        </div>
        <span className="tag" style={cssVar({ c: color })}>
          {label}
        </span>
      </div>
      {children}
    </div>
  );
};

export const PlanBody = ({ plan, onSwap, onRemove }: { plan: SessionPlan; onSwap?: (i: number) => void; onRemove?: (i: number) => void }) => (
  <div className="stack mt-16" style={{ ['--gap' as string]: '10px' }}>
    {plan.warmup.length > 0 && (
      <div className="small">
        <span className="eyebrow">Calentamiento</span>
        <div className="text-2 mt-4">{plan.warmup.join(' · ')}</div>
      </div>
    )}
    {plan.blocks?.map((b, i) => (
      <div key={i} className="small">
        <span className="bold">{b.label}: </span>
        <span className="text-2">{b.detail}</span>
      </div>
    ))}
    {plan.exercises.length > 0 && (
      <div className="list">
        {plan.exercises.map((e, i) => (
          <div key={i} className="list-row" style={{ minHeight: 48, padding: '9px 12px', borderLeft: e.supersetGroup ? '3px solid var(--violet)' : undefined }}>
            <div className="grow">
              <div className="small bold ellipsis">{exerciseName(e.exerciseId)}</div>
              <div className="tiny muted">
                {e.sets} × {e.reps} · {e.restSec}s{e.supersetGroup ? ` · ${e.supersetGroup.startsWith('C') ? 'circuito' : 'superserie'}` : ''}
              </div>
            </div>
            {onSwap && (
              <button className="icon-btn sm plain" aria-label="Sustituir" onClick={() => onSwap(i)}>
                <ArrowLeftRight size={15} />
              </button>
            )}
            {onRemove && plan.exercises.length > 2 && (
              <button className="icon-btn sm plain" aria-label="Quitar" onClick={() => onRemove(i)}>
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ))}
      </div>
    )}
    {plan.cooldown.length > 0 && (
      <div className="small">
        <span className="eyebrow">Vuelta a la calma</span>
        <div className="text-2 mt-4">{plan.cooldown.join(' · ')}</div>
      </div>
    )}
  </div>
);

export const CoachResult = () => {
  const coach = useCoach();
  const st = useStore();
  const nav = useNavigate();
  const start = useStartTemplate();
  const [open, setOpen] = useState<string | null>(null);
  const [swap, setSwap] = useState<{ opt: string; idx: number } | null>(null);
  const [schedule, setSchedule] = useState<SessionOption | null>(null);
  const [date, setDate] = useState(today());
  if (!coach.request || !coach.options) return <Navigate to="/coach" replace />;
  const req = coach.request;
  const options = coach.options;

  const regen = (patch: Partial<typeof req>) => {
    const r = { ...req, ...patch };
    coach.set({ request: r, options: generateOptions(r) });
  };
  const updatePlan = (id: string, fn: (p: SessionPlan) => SessionPlan) =>
    coach.set({ options: options.map((o) => (o.id === id ? { ...o, plan: (() => { const p = fn(o.plan); return { ...p, minutes: p.blocks?.length ? p.minutes : estimateMinutes(p.exercises) + (req.minutes <= 20 ? 5 : 10) }; })() } : o)) });

  return (
    <div className="screen">
      <TopBar back title="Opciones del coach" />
      <div className="row wrap" style={{ marginBottom: 14 }}>
        <div className="row card tight" style={{ ['--gap' as string]: '4px', padding: 4 }}>
          <button className="icon-btn sm plain" aria-label="Menos tiempo" onClick={() => regen({ minutes: Math.max(15, req.minutes - 10) })}>
            <Minus size={16} />
          </button>
          <span className="small bold kbd-num" style={{ minWidth: 52, textAlign: 'center' }}>
            {req.minutes} min
          </span>
          <button className="icon-btn sm plain" aria-label="Más tiempo" onClick={() => regen({ minutes: Math.min(120, req.minutes + 10) })}>
            <Plus size={16} />
          </button>
        </div>
        <button className={`chip ${req.easy ? 'on' : ''}`} onClick={() => regen({ easy: !req.easy })} style={cssVar({ c: 'var(--green)' })}>
          {req.easy ? 'Versión suave' : 'Intensidad normal'}
        </button>
        <button className="chip" onClick={() => regen({ seed: (req.seed ?? 1) + 1 })}>
          <Shuffle size={14} /> Otras opciones
        </button>
      </div>

      {options.length === 0 && <p className="text-2">No hay opciones con estos filtros. Prueba con más tiempo, otro objetivo o más material.</p>}

      <div className="stack">
        {options.map((o) => (
          <PlanCard key={o.id} plan={o.plan}>
            <div className="mt-8">
              {!o.plan.title.endsWith(o.name) && o.plan.title !== o.name && <div className="small bold">{o.name}</div>}
              <div className="small muted">{o.difference}</div>
              <div className="tiny muted mt-4">{o.plan.summary}</div>
            </div>
            {open === o.id ? (
              <PlanBody
                plan={o.plan}
                onSwap={o.plan.exercises.length && ['gym', 'home', 'calisthenics'].includes(o.plan.sport) ? (idx) => setSwap({ opt: o.id, idx }) : undefined}
                onRemove={['gym', 'home', 'calisthenics'].includes(o.plan.sport) ? (idx) => updatePlan(o.id, (p) => ({ ...p, exercises: p.exercises.filter((_, j) => j !== idx) })) : undefined}
              />
            ) : (
              <button className="btn ghost sm mt-8" style={{ paddingLeft: 0 }} onClick={() => setOpen(o.id)}>
                Ver detalle y modificar
              </button>
            )}
            <div className="row mt-16">
              <button className="btn primary sm grow" onClick={() => start({ plan: o.plan })}>
                <Play size={14} /> Empezar
              </button>
              <button className="btn sm" aria-label="Añadir al calendario" onClick={() => setSchedule(o)}>
                <CalendarPlus size={16} />
              </button>
              {o.plan.exercises.length > 0 && (
                <button
                  className="btn sm"
                  aria-label="Guardar como rutina"
                  onClick={() => {
                    st.saveRoutine({ name: o.plan.title, sport: ['gym', 'home', 'calisthenics'].includes(o.plan.sport) ? o.plan.sport : 'home', exercises: o.plan.exercises, source: 'coach' });
                    toast('Guardada en rutinas');
                  }}
                >
                  <BookmarkPlus size={16} />
                </button>
              )}
            </div>
          </PlanCard>
        ))}
      </div>

      <ExercisePicker
        open={!!swap}
        title="Sustituir ejercicio"
        replacing={swap ? options.find((o) => o.id === swap.opt)?.plan.exercises[swap.idx]?.exerciseId : undefined}
        onClose={() => setSwap(null)}
        onPick={(id) => swap && updatePlan(swap.opt, (p) => ({ ...p, exercises: p.exercises.map((e, j) => (j === swap.idx ? { ...e, exerciseId: id } : e)) }))}
      />
      <Sheet
        open={!!schedule}
        onClose={() => setSchedule(null)}
        title="Añadir al calendario"
        footer={
          <button
            className="btn primary block"
            onClick={() => {
              if (!schedule) return;
              st.addPlan({ date, sport: schedule.plan.sport, title: schedule.plan.title, minutes: schedule.plan.minutes, plan: schedule.plan });
              setSchedule(null);
              toast('Sesión añadida al calendario');
              nav('/coach/calendar');
            }}
          >
            Añadir
          </button>
        }
      >
        <Field label="Fecha">
          <input className="input" type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value || today())} />
        </Field>
      </Sheet>
    </div>
  );
};
