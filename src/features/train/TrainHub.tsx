import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookmarkPlus, BookOpen, CalendarDays, CalendarPlus, ChevronRight, History, Play, Plus, Timer } from 'lucide-react';
import type { EquipmentId, GoalId, SessionPlan, SportId } from '@/domain/types';
import { useStore } from '@/store/store';
import { LEVELS, SPORTS, sportById } from '@/data/catalog';
import { SportArt, SportThumb } from '@/components/Art';
import { SportBadge } from '@/components/SportIcon';
import { generateOptions, estimateMinutes, type Focus } from '@/engine/generator';
import { requestFromProfile } from '@/engine/planner';
import { Field, SectionHead, Sheet, toast } from '@/ui/ui';
import { relativeDay, today } from '@/utils/date';
import { PlanBody, PlanCard } from '@/features/coach/CoachResult';
import { useStartPlan, useStartTemplate } from './useStartPlan';

const GYM_EQUIP: EquipmentId[] = ['none', 'barbell', 'dumbbells', 'bench', 'machines', 'cable', 'pullup_bar', 'kettlebell', 'dip_station', 'box'];
const STRENGTH = new Set<SportId>(['gym', 'home', 'calisthenics']);

/** Sesiones destacadas por deporte, generadas por el motor con el perfil del usuario. */
const FEATURED: Partial<Record<SportId, { name: string; goal: GoalId; focus: Focus }[]>> = {
  gym: [
    { name: 'Fuerza total', goal: 'strength', focus: 'full' },
    { name: 'Hipertrofia superior', goal: 'hypertrophy', focus: 'upper' },
    { name: 'Pierna y glúteo', goal: 'hypertrophy', focus: 'lower' },
    { name: 'Core de acero', goal: 'core', focus: 'core' },
  ],
  home: [
    { name: 'Cuerpo completo en casa', goal: 'conditioning', focus: 'full' },
    { name: 'Fuerza sin material', goal: 'strength', focus: 'full' },
    { name: 'Core y abdomen', goal: 'core', focus: 'core' },
  ],
  calisthenics: [
    { name: 'Empuje y tirón', goal: 'strength', focus: 'full' },
    { name: 'Tren superior', goal: 'strength', focus: 'upper' },
  ],
  football: [{ name: 'Velocidad', goal: 'speed', focus: 'full' }, { name: 'Resistencia', goal: 'endurance', focus: 'full' }, { name: 'Prevención', goal: 'health', focus: 'full' }],
  running: [{ name: 'Rodaje', goal: 'endurance', focus: 'full' }, { name: 'Series', goal: 'speed', focus: 'full' }],
  swimming: [{ name: 'Técnica', goal: 'health', focus: 'full' }, { name: 'Resistencia', goal: 'endurance', focus: 'full' }, { name: 'Velocidad', goal: 'speed', focus: 'full' }],
  cycling: [{ name: 'Fondo', goal: 'endurance', focus: 'full' }, { name: 'Intervalos', goal: 'cardio', focus: 'full' }],
  mobility: [{ name: 'Movilidad completa', goal: 'mobility', focus: 'mobility' }],
};

export const TrainHub = () => {
  const nav = useNavigate();
  const profile = useStore((s) => s.profile)!;
  const routines = useStore((s) => s.routines);
  const plans = useStore((s) => s.plans);
  const startPlan = useStartPlan();
  const startTpl = useStartTemplate();
  const sports = useMemo(() => [...SPORTS].sort((a, b) => Number(profile.sports.includes(b.id)) - Number(profile.sports.includes(a.id))), [profile.sports]);
  const [sport, setSport] = useState<SportId>(sports[0].id);
  const [preview, setPreview] = useState<SessionPlan | null>(null);
  const def = sportById(sport);
  const levelName = LEVELS.find((l) => l.id === profile.level)!.name;

  const reqFor = (over: { goal?: GoalId; focus?: Focus; minutes?: number; seed?: number }) =>
    requestFromProfile(profile, {
      sport,
      goal: over.goal,
      focus: over.focus ?? 'full',
      minutes: over.minutes ?? profile.sessionMinutes,
      equipment: sport === 'gym' ? [...new Set([...profile.equipment, ...GYM_EQUIP])] : sport === 'calisthenics' ? [...new Set<EquipmentId>([...profile.equipment, 'pullup_bar', 'dip_station'])] : profile.equipment,
      seed: over.seed,
    });

  const featured = useMemo(
    () =>
      (FEATURED[sport] ?? [])
        .map((f, i) => {
          const o = generateOptions(reqFor({ goal: f.goal, focus: f.focus, seed: 11 + i }))[0];
          return o ? { name: f.name, plan: { ...o.plan, title: f.name } } : null;
        })
        .filter((x): x is { name: string; plan: SessionPlan } => !!x),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sport, profile],
  );
  const myRoutines = routines.filter((r) => r.sport === sport || (sport === 'gym' && !STRENGTH.has(r.sport)));
  const upcoming = plans.filter((p) => p.status === 'planned' && p.date >= today() && p.sport === sport).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2);

  const heroAction = () => {
    if (sport === 'home') nav('/train/home');
    else if (def.setBased) void startTpl({ sport, title: sport === 'gym' ? 'Entrenamiento libre' : def.name });
    else nav(`/train/log/${sport}`);
  };

  return (
    <div className="screen">
      <div className="topbar">
        <div className="title">
          <h1 className="h1">Entrenamiento</h1>
        </div>
        <button className="icon-btn" aria-label="Temporizador" onClick={() => nav('/train/timer')}>
          <Timer size={18} />
        </button>
      </div>

      <div className="chips scroll" role="tablist" style={{ marginBottom: 14 }}>
        {sports.map((s) => (
          <button key={s.id} role="tab" aria-selected={sport === s.id} className={`chip ${sport === s.id ? 'on' : ''}`} onClick={() => setSport(s.id)}>
            {s.name}
          </button>
        ))}
      </div>

      <SportArt sport={sport} height={196}>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="grow">
            <div className="display" style={{ fontSize: 28, color: '#fff' }}>{def.name}</div>
            <div className="tiny mt-4" style={{ color: 'rgba(255,255,255,.75)', maxWidth: 210 }}>{def.description}</div>
          </div>
          <button className="btn accent sm" onClick={heroAction}>
            {def.setBased && sport !== 'home' ? <><Play size={15} /> Libre</> : sport === 'home' ? <><Play size={15} /> Elegir</> : <><Plus size={15} /> Registrar</>}
          </button>
        </div>
      </SportArt>

      {upcoming.length > 0 && (
        <div className="section">
          <SectionHead title="Planificado" action="Calendario" to="/coach/calendar" />
          <div className="list">
            {upcoming.map((p) => (
              <button key={p.id} className="list-row" onClick={() => startPlan(p)}>
                <SportBadge sport={p.sport} />
                <div className="grow">
                  <div className="bold small ellipsis">{p.title}</div>
                  <div className="tiny muted">{relativeDay(p.date)} · {p.isMatch ? 'Partido' : `${p.minutes} min`}</div>
                </div>
                <Play size={16} className="chev" />
              </button>
            ))}
          </div>
        </div>
      )}

      {(featured.length > 0 || myRoutines.length > 0) && (
        <div className="section">
          <SectionHead title={STRENGTH.has(sport) ? 'Rutinas destacadas' : 'Sesiones destacadas'} action={STRENGTH.has(sport) ? 'Ver todas' : undefined} to="/train/routines" />
          <div className="stack" style={{ ['--gap' as string]: '10px' }}>
            {myRoutines.slice(0, 3).map((r, i) => (
              <button key={r.id} className="card tight tap row" onClick={() => nav(`/train/routines/${r.id}`)}>
                <SportThumb sport={r.sport} variant={i} />
                <div className="grow">
                  <div className="bold">{r.name}</div>
                  <div className="tiny muted">{estimateMinutes(r.exercises) + 8} min · Tu rutina</div>
                </div>
                <ChevronRight size={18} className="muted" />
              </button>
            ))}
            {featured.map((f, i) => (
              <button key={f.name} className="card tight tap row" onClick={() => setPreview(f.plan)}>
                <SportThumb sport={sport} variant={i + myRoutines.slice(0, 3).length} />
                <div className="grow">
                  <div className="bold">{f.name}</div>
                  <div className="tiny muted">{f.plan.minutes} min · Nivel: {levelName}</div>
                </div>
                <ChevronRight size={18} className="muted" />
              </button>
            ))}
          </div>
        </div>
      )}

      {sport !== 'other' && sport !== 'recovery' && (
        <div className="section">
          <SectionHead title="Por tiempo" />
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
            {[15, 30, 45, 60].map((m) => (
              <button
                key={m}
                className="chip"
                style={{ justifyContent: 'center', padding: 0, minWidth: 0 }}
                onClick={() => {
                  const goal: GoalId = sport === 'mobility' ? 'mobility' : STRENGTH.has(sport) ? (m <= 20 ? 'conditioning' : profile.goals[0]) : sport === 'football' ? 'speed' : 'endurance';
                  const o = generateOptions(reqFor({ goal, minutes: m, focus: sport === 'mobility' ? 'mobility' : 'full', seed: m }))[0];
                  if (o) setPreview({ ...o.plan, title: `${def.name} · ${m} min` });
                  else toast('No hay una sesión de ese tiempo para este deporte');
                }}
              >
                {m} min
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="section grid-2">
        {[
          { icon: BookOpen, label: 'Biblioteca', to: '/train/library' },
          { icon: History, label: 'Historial', to: '/train/history' },
          { icon: CalendarDays, label: 'Calendario', to: '/coach/calendar' },
          { icon: Timer, label: 'Temporizador', to: '/train/timer' },
        ].map(({ icon: Icon, label, to }) => (
          <button key={to} className="card tap tight row" onClick={() => nav(to)}>
            <Icon size={19} color="var(--accent)" />
            <span className="small bold">{label}</span>
          </button>
        ))}
      </div>

      <PlanPreview plan={preview} onClose={() => setPreview(null)} />
    </div>
  );
};

/** Vista previa de una sesión con acciones: empezar, guardar como rutina, programar. */
export const PlanPreview = ({ plan, onClose }: { plan: SessionPlan | null; onClose: () => void }) => {
  const st = useStore();
  const start = useStartTemplate();
  const [date, setDate] = useState(today());
  const [scheduling, setScheduling] = useState(false);
  if (!plan) return null;
  const strength = STRENGTH.has(plan.sport);
  return (
    <Sheet
      open
      onClose={() => { setScheduling(false); onClose(); }}
      title={plan.title}
      footer={
        scheduling ? (
          <button className="btn primary block" onClick={() => { st.addPlan({ date, sport: plan.sport, title: plan.title, minutes: plan.minutes, plan }); toast('Añadida al calendario'); setScheduling(false); onClose(); }}>
            Añadir el {relativeDay(date).toLowerCase()}
          </button>
        ) : (
          <>
            <button className="btn" aria-label="Programar" onClick={() => setScheduling(true)}><CalendarPlus size={18} /></button>
            {strength && (
              <button className="btn" aria-label="Guardar como rutina" onClick={() => { st.saveRoutine({ name: plan.title, sport: plan.sport, exercises: plan.exercises, source: 'coach' }); toast('Guardada en rutinas'); }}>
                <BookmarkPlus size={18} />
              </button>
            )}
            <button className="btn accent grow" onClick={() => { onClose(); void start({ plan }); }}><Play size={16} /> Empezar</button>
          </>
        )
      }
    >
      {scheduling ? (
        <Field label="Fecha"><input className="input" type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value || today())} /></Field>
      ) : (
        <PlanCard plan={plan}>
          <PlanBody plan={plan} />
        </PlanCard>
      )}
    </Sheet>
  );
};
