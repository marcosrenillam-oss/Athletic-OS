import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, Layers } from 'lucide-react';
import { useStore } from '@/store/store';
import { PROGRAMS, type ProgramDef } from '@/data/programs';
import { planMonth } from '@/engine/planner';
import { equipmentName, goalName, LEVELS, sportById, WEEKDAYS } from '@/data/catalog';
import { SportBadge } from '@/components/SportIcon';
import { Chip, cssVar, Field, Segmented, Sheet, toast, TopBar } from '@/ui/ui';
import { addDays, formatDate, startOfWeek, today } from '@/utils/date';
import { slotsToPlans, WeekView } from './PlanResult';
import { uid } from '@/utils/id';

export const ProgramsScreen = () => {
  const profile = useStore((s) => s.profile)!;
  const plans = useStore((s) => s.plans);
  const [cat, setCat] = useState<string | null>(null);
  const [open, setOpen] = useState<ProgramDef | null>(null);
  const cats = [...new Set(PROGRAMS.map((p) => p.category))];
  const list = PROGRAMS.filter((p) => !cat || p.category === cat).sort((a, b) => Number(b.sports.some((s) => profile.sports.includes(s))) - Number(a.sports.some((s) => profile.sports.includes(s))));
  const activeIds = new Set(plans.filter((p) => p.programId && p.status === 'planned' && p.date >= today()).map((p) => p.programId!.split(':')[0]));
  return (
    <div className="screen">
      <TopBar back title="Programas" />
      <p className="small text-2" style={{ marginBottom: 12 }}>Planes de 4 semanas con progresión y descarga. Las sesiones se adaptan a tu nivel, material y zonas a evitar.</p>
      <div className="chips scroll" style={{ marginBottom: 14 }}>
        <Chip on={!cat} onClick={() => setCat(null)}>Todos</Chip>
        {cats.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
      </div>
      <div className="stack">
        {list.map((p) => (
          <button key={p.id} className="card tap" onClick={() => setOpen(p)}>
            <div className="row">
              <div className="row" style={{ ['--gap' as string]: '-6px' }}>{[...new Set(p.sports)].slice(0, 3).map((s) => <SportBadge key={s} sport={s} />)}</div>
              <div className="grow" />
              {activeIds.has(p.id) && <span className="tag" style={cssVar({ c: 'var(--green)' })}>Activo</span>}
              <span className="tag">{LEVELS.find((l) => l.id === p.level)?.name}</span>
            </div>
            <div className="h3 mt-8">{p.name}</div>
            <div className="small muted mt-4">{p.description}</div>
            <div className="tiny muted mt-8">4 semanas · {p.days.length} días/sem · {p.minutes} min · {goalName(p.goal)}</div>
          </button>
        ))}
      </div>
      {open && <ProgramSheet p={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

const ProgramSheet = ({ p, onClose }: { p: ProgramDef; onClose: () => void }) => {
  const st = useStore();
  const profile = st.profile!;
  const nav = useNavigate();
  const [days, setDays] = useState(p.days);
  const [week, setWeek] = useState(0);
  const [start, setStart] = useState<'this' | 'next'>('next');
  const equipment = p.sports.includes('gym') ? p.equipment : [...new Set([...p.equipment, ...profile.equipment])];
  const month = useMemo(() => planMonth({ days, sports: p.sports, goal: p.goal, minutes: p.minutes, equipment, level: profile.level === 'beginner' && p.level !== 'beginner' ? 'beginner' : p.level, avoid: profile.avoidMuscles, disliked: profile.dislikedExercises, seed: 3 }), [days, p, profile, equipment]);
  const monday = start === 'this' ? startOfWeek(today()) : addDays(startOfWeek(today()), 7);
  const add = () => {
    const programId = `${p.id}:${uid()}`;
    const entries = slotsToPlans(month.map((m) => m.slots), monday, programId);
    st.addPlans(entries);
    toast(`Programa añadido: ${entries.length} sesiones`);
    onClose();
    nav('/coach/calendar');
  };
  return (
    <Sheet open onClose={onClose} title={p.name} footer={<button className="btn primary block" disabled={!days.length} onClick={add}><CalendarPlus size={17} /> Empezar programa</button>}>
      <p className="small text-2">{p.description}</p>
      <div className="row wrap mt-8" style={{ ['--gap' as string]: '6px' }}>
        {[...new Set(p.sports)].map((s) => <span key={s} className="tag" style={cssVar({ c: sportById(s).color })}>{sportById(s).name}</span>)}
        <span className="tag">{goalName(p.goal)}</span>
        <span className="tag">{p.minutes} min</span>
      </div>
      <p className="tiny muted mt-8"><b>Progresión:</b> {p.progression}</p>
      <p className="tiny muted mt-4"><b>Material:</b> {p.equipment.filter((e) => e !== 'none').map(equipmentName).join(', ') || 'Ninguno'}</p>
      {profile.level === 'beginner' && p.level !== 'beginner' && <p className="tiny mt-4" style={{ color: 'var(--gold)' }}>Adaptado a nivel principiante según tu perfil.</p>}
      <div className="mt-16">
        <Field label="Días">
          <div className="row" style={{ ['--gap' as string]: '6px' }}>
            {WEEKDAYS.map((d, i) => (
              <button key={i} className={`chip ${days.includes(i) ? 'on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0 }} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())}>{d}</button>
            ))}
          </div>
        </Field>
      </div>
      <div className="mt-16">
        <Segmented value={String(week)} onChange={(v) => setWeek(Number(v))} options={month.map((m, i) => ({ id: String(i), label: m.label }))} />
      </div>
      <div className="mt-16"><WeekView slots={month[week].slots} days={days} /></div>
      <div className="mt-16">
        <Field label="Inicio">
          <Segmented value={start} onChange={setStart} options={[{ id: 'this', label: 'Esta semana' }, { id: 'next', label: `Lunes ${formatDate(addDays(startOfWeek(today()), 7))}` }]} />
        </Field>
      </div>
      {!days.length && <p className="small muted mt-8 row"><Layers size={14} /> Elige al menos un día.</p>}
    </Sheet>
  );
};
