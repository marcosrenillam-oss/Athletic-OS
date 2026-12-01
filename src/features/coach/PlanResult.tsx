import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { CalendarPlus, ChevronDown, ChevronUp, Moon, Shuffle } from 'lucide-react';
import type { PlannedSession } from '@/domain/types';
import { useStore } from '@/store/store';
import { planMonth, planWeek, type PlanInput, type WeekSlot } from '@/engine/planner';
import { WEEKDAYS_LONG } from '@/data/catalog';
import { Segmented, toast, TopBar } from '@/ui/ui';
import { addDays, formatDate, startOfWeek, today } from '@/utils/date';
import { useCoach } from './coachState';
import { PlanBody, PlanCard } from './CoachResult';

/** Convierte un plan semanal/mensual en entradas de calendario a partir de un lunes. */
export const slotsToPlans = (weeks: WeekSlot[][], monday: string, programId?: string): Omit<PlannedSession, 'id' | 'status'>[] => {
  const out: Omit<PlannedSession, 'id' | 'status'>[] = [];
  weeks.forEach((slots, w) =>
    slots.forEach((s) => {
      const date = addDays(monday, w * 7 + s.weekday);
      if (date < today() || !s.plan) return;
      out.push({ date, sport: s.sport, title: s.plan.title, minutes: s.plan.minutes, plan: s.plan, programId });
    }),
  );
  return out;
};

export const WeekView = ({ slots, days }: { slots: WeekSlot[]; days?: number[] }) => {
  const [open, setOpen] = useState<number | null>(null);
  const all = Array.from({ length: 7 }, (_, i) => i);
  return (
    <div className="stack" style={{ ['--gap' as string]: '8px' }}>
      {all.map((wd) => {
        const s = slots.find((x) => x.weekday === wd);
        if (!s || !s.plan)
          return (days ?? []).includes(wd) || !s ? (
            <div key={wd} className="row card tight" style={{ opacity: 0.6 }}>
              <span className="small bold" style={{ width: 84 }}>{WEEKDAYS_LONG[wd]}</span>
              <Moon size={15} className="muted" />
              <span className="small muted">Descanso</span>
            </div>
          ) : null;
        return (
          <div key={wd}>
            <div className="eyebrow" style={{ margin: '6px 0 6px 4px' }}>{WEEKDAYS_LONG[wd]}</div>
            <PlanCard plan={s.plan}>
              <div className="row between mt-8">
                <span className="tiny muted">{s.plan.summary}</span>
                <button className="icon-btn sm plain" aria-label="Ver detalle" onClick={() => setOpen(open === wd ? null : wd)}>
                  {open === wd ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
              </div>
              {open === wd && <PlanBody plan={s.plan} />}
            </PlanCard>
          </div>
        );
      })}
    </div>
  );
};

export const PlanResult = () => {
  const coach = useCoach();
  const st = useStore();
  const nav = useNavigate();
  const [start, setStart] = useState<'this' | 'next'>('next');
  const [week, setWeek] = useState(0);
  const input = coach.planInput;
  const data = useMemo(() => {
    if (!input) return null;
    const pi: PlanInput = input;
    return input.kind === 'week' ? [{ week: 1, label: 'Semana tipo', slots: planWeek(pi) }] : planMonth(pi);
  }, [input]);
  if (!input || !data) return <Navigate to="/coach" replace />;

  const monday = start === 'this' ? startOfWeek(today()) : addDays(startOfWeek(today()), 7);
  const add = () => {
    const plans = slotsToPlans(data.map((d) => d.slots), monday);
    st.addPlans(plans);
    toast(`${plans.length} sesiones añadidas al calendario`);
    nav('/coach/calendar');
  };
  const cur = data[Math.min(week, data.length - 1)];
  const hardInRow = cur.slots.some((s, i) => i > 0 && s.hard && cur.slots[i - 1].hard && s.weekday - cur.slots[i - 1].weekday === 1);

  return (
    <div className="screen">
      <TopBar back title={input.kind === 'week' ? 'Plan semanal' : 'Plan de 4 semanas'} right={<button className="icon-btn" aria-label="Otra variación" onClick={() => coach.set({ planInput: { ...input, seed: (input.seed ?? 1) + 1 } })}><Shuffle size={18} /></button>} />
      <p className="small text-2" style={{ marginBottom: 14 }}>
        {input.days.length} días · {input.minutes} min por sesión. Reparto pensado para no encadenar días intensos{hardInRow ? ' (con tus días elegidos hay dos seguidos: la segunda sesión se ha suavizado cuando es posible)' : ''}.
      </p>
      {data.length > 1 && (
        <>
          <Segmented value={String(week)} onChange={(v) => setWeek(Number(v))} options={data.map((d, i) => ({ id: String(i), label: `S${d.week}` }))} />
          <div className="small muted center mt-8" style={{ marginBottom: 10 }}>Semana {cur.week}: <b className="text-2">{cur.label}</b></div>
        </>
      )}
      <WeekView slots={cur.slots} days={input.days} />
      <div className="section card">
        <div className="label">Empezar</div>
        <div className="mt-8">
          <Segmented value={start} onChange={setStart} options={[{ id: 'this', label: 'Esta semana' }, { id: 'next', label: `Lunes ${formatDate(addDays(startOfWeek(today()), 7))}` }]} />
        </div>
      </div>
      <div className="action-bar">
        <button className="btn primary lg block" onClick={add}><CalendarPlus size={18} /> Añadir al calendario</button>
      </div>
      <div style={{ height: 60 }} />
    </div>
  );
};
