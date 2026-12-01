import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit, ChevronRight, Flame, FlaskConical, HeartPulse, Play, Plus, Settings2, Target, Trophy } from 'lucide-react';
import type { HomeWidgetId, PlannedSession } from '@/domain/types';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { Avatar } from '@/components/Avatar';
import { SportBadge, SportGlyph } from '@/components/SportIcon';
import { HBarList } from '@/components/Charts';
import { sportById, WEEKDAYS } from '@/data/catalog';
import { addDays, greeting, relativeDay, startOfWeek, today } from '@/utils/date';
import { fmtMinutes, fmtNumber } from '@/utils/format';
import { periodBounds, streak, summarize } from '@/engine/stats';
import { loadStatus } from '@/engine/load';
import { goalProgress, goalTitle } from '@/engine/goals';
import { isValidLog } from '@/engine/validity';
import { Bar, cssVar, Empty, Ring, SectionHead } from '@/ui/ui';
import { fmtRecord } from '@/features/progress/recordFormat';
import { useStartPlan } from '@/features/train/useStartPlan';

export const HomeScreen = () => {
  const s = useStore();
  const p = s.profile!;
  const nav = useNavigate();
  const widgets = s.settings.homeWidgets.filter((w) => w.visible);

  const blocks: Record<HomeWidgetId, () => ReactNode> = {
    today: () => <TodayWidget key="today" />,
    level: () => <LevelWidget key="level" />,
    week: () => <WeekWidget key="week" />,
    load: () => <LoadWidget key="load" />,
    streak: () => <StreakWidget key="streak" />,
    goals: () => <GoalsWidget key="goals" />,
    records: () => <RecordsWidget key="records" />,
    sports: () => <SportsWidget key="sports" />,
    coach: () => <CoachWidget key="coach" />,
  };

  return (
    <div className="screen">
      <header className="row" style={{ marginBottom: 18 }}>
        <button onClick={() => nav('/profile')} aria-label="Perfil">
          <Avatar config={p.avatar} size={46} />
        </button>
        <div className="grow">
          <div className="small muted">{greeting()},</div>
          <div className="display" style={{ fontSize: 26, textTransform: 'uppercase' }}>
            {p.name}
          </div>
        </div>
        <button className="icon-btn" aria-label="Personalizar inicio" onClick={() => nav('/profile/settings')}>
          <Settings2 size={18} />
        </button>
      </header>
      {s.demo && (
        <button className="demo-banner" style={{ width: '100%' }} onClick={() => nav('/profile/data')}>
          <FlaskConical size={16} color="var(--gold)" />
          <span className="grow" style={{ textAlign: 'left' }}>
            Estás viendo <b>datos de demostración</b>. Toca para gestionarlos.
          </span>
        </button>
      )}
      <div className="stack" style={{ ['--gap' as string]: '14px' }}>
        {widgets.map((w) => blocks[w.id]())}
      </div>
    </div>
  );
};

// ───────── Widgets ─────────

const TodayWidget = () => {
  const plans = useStore((s) => s.plans);
  const nav = useNavigate();
  const start = useStartPlan();
  const t = today();
  const todays = plans.filter((x) => x.date === t && x.status === 'planned');
  const next = plans.filter((x) => x.date > t && x.status === 'planned').sort((a, b) => a.date.localeCompare(b.date))[0];
  const done = plans.filter((x) => x.date === t && x.status === 'done');
  const main: PlannedSession | undefined = todays[0];

  if (!main)
    return (
      <div className="card hero">
        <div className="eyebrow">Hoy</div>
        <div className="h2 mt-8">{done.length ? 'Sesión de hoy completada' : 'Sin sesión planificada'}</div>
        <p className="small muted mt-4">
          {next ? `Próxima: ${next.title} · ${relativeDay(next.date)}` : 'Pide una sesión al coach o empieza un entrenamiento libre.'}
        </p>
        <div className="row mt-16">
          <button className="btn lime grow" onClick={() => nav('/train')}>
            <Play size={17} /> Entrenar
          </button>
          <button className="btn grow" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'transparent' }} onClick={() => nav('/coach')}>
            <BrainCircuit size={17} /> Coach
          </button>
        </div>
      </div>
    );

  return (
    <div className="card hero">
      <div className="row between">
        <div className="eyebrow">Plan de hoy</div>
        <span className="tag" style={cssVar({ c: '#fff' })}>
          <SportGlyph sport={main.sport} size={12} /> {sportById(main.sport).name}
        </span>
      </div>
      <div className="display mt-8" style={{ fontSize: 30, textTransform: 'uppercase' }}>
        {main.title}
      </div>
      <p className="small muted mt-4">
        {main.isMatch ? 'Partido' : `${main.minutes} min`}
        {main.plan ? ` · ${main.plan.summary}` : ''}
        {todays.length > 1 ? ` · +${todays.length - 1} más` : ''}
      </p>
      <div className="row mt-16">
        <button className="btn lime grow" onClick={() => start(main)}>
          <Play size={17} /> Empezar
        </button>
        <button className="btn" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'transparent' }} onClick={() => nav('/coach/calendar')}>
          Calendario
        </button>
      </div>
    </div>
  );
};

const LevelWidget = () => {
  const d = useDerived();
  const nav = useNavigate();
  return (
    <button className="card tap" onClick={() => nav('/progress/ranks')}>
      <div className="row" style={{ ['--gap' as string]: '14px' }}>
        <Ring value={d.level.progress} size={68} stroke={6} color={d.rank.rank.color}>
          <div className="center">
            <div className="num" style={{ fontSize: 24 }}>
              {d.level.level}
            </div>
            <div className="tiny muted" style={{ fontSize: 9, marginTop: -2 }}>
              NIVEL
            </div>
          </div>
        </Ring>
        <div className="grow">
          <div className="eyebrow">Rango</div>
          <div className="display" style={{ fontSize: 24, textTransform: 'uppercase', color: d.rank.rank.color }}>
            {d.rank.rank.name}
          </div>
          <div className="small muted kbd-num">
            {fmtNumber(d.level.into)} / {fmtNumber(d.level.needed)} XP · {fmtNumber(d.xp.total)} XP total
          </div>
        </div>
        <ChevronRight size={18} className="muted" />
      </div>
    </button>
  );
};

const WeekWidget = () => {
  const logs = useStore((s) => s.logs);
  const plans = useStore((s) => s.plans);
  const nav = useNavigate();
  const t = today();
  const wk = startOfWeek(t);
  const { from, to } = periodBounds('week');
  const sum = summarize(logs, from, to);
  return (
    <button className="card tap" onClick={() => nav('/progress')}>
      <div className="card-title">
        <span className="h3">Esta semana</span>
        <span className="small muted kbd-num">
          {sum.sessions} sesiones · {fmtMinutes(sum.minutes)}
        </span>
      </div>
      <div className="grid-7" style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 }}>
        {WEEKDAYS.map((d, i) => {
          const date = addDays(wk, i);
          const dayLogs = logs.filter((l) => l.date === date && isValidLog(l));
          const planned = plans.some((p) => p.date === date && p.status === 'planned');
          const isToday = date === t;
          const sport = dayLogs[0]?.sport;
          return (
            <div key={i} className="center">
              <div className="tiny" style={{ color: isToday ? 'var(--text)' : 'var(--muted)', fontWeight: isToday ? 700 : 500 }}>
                {d}
              </div>
              <div
                style={{
                  marginTop: 6,
                  height: 38,
                  borderRadius: 11,
                  display: 'grid',
                  placeItems: 'center',
                  background: sport ? `color-mix(in srgb, ${sportById(sport).color} 22%, var(--surface-2))` : 'var(--surface-2)',
                  color: sport ? sportById(sport).color : 'var(--muted)',
                  border: isToday ? '1.5px solid var(--blue)' : planned ? '1.5px dashed var(--line-strong)' : '1.5px solid transparent',
                }}
              >
                {sport ? <SportGlyph sport={sport} size={16} /> : planned ? <span className="dot" style={cssVar({ c: 'var(--muted)' })} /> : null}
              </div>
            </div>
          );
        })}
      </div>
    </button>
  );
};

const LoadWidget = () => {
  const logs = useStore((s) => s.logs);
  const recovery = useStore((s) => s.recovery);
  const nav = useNavigate();
  const st = loadStatus(logs, recovery);
  const color = st.zone === 'optimal' ? 'var(--green)' : st.zone === 'low' ? 'var(--cyan)' : st.zone === 'insufficient' ? 'var(--muted)' : st.zone === 'high' ? 'var(--orange)' : 'var(--red)';
  return (
    <button className="card tap" onClick={() => nav('/coach/recovery')}>
      <div className="row" style={{ ['--gap' as string]: '12px' }}>
        <div className="ico lg" style={cssVar({ c: color })}>
          <HeartPulse size={22} />
        </div>
        <div className="grow">
          <div className="row between">
            <span className="h3">{st.label}</span>
            {st.readiness !== null && <span className="tag" style={cssVar({ c: st.readiness >= 60 ? 'var(--green)' : st.readiness >= 40 ? 'var(--gold)' : 'var(--red)' })}>Recuperación {st.readiness}%</span>}
          </div>
          <p className="small muted mt-4">{st.advice}</p>
        </div>
      </div>
      {st.readiness === null && (
        <div className="row mt-8 small" style={{ color: 'var(--blue-2)', fontWeight: 600 }}>
          <Plus size={14} /> Registrar cómo te encuentras hoy
        </div>
      )}
    </button>
  );
};

const StreakWidget = () => {
  const logs = useStore((s) => s.logs);
  const st = streak(logs);
  return (
    <div className="grid-2">
      <div className="card">
        <div className="row" style={{ ['--gap' as string]: '6px' }}>
          <Flame size={16} color="var(--orange)" />
          <span className="eyebrow">Racha diaria</span>
        </div>
        <div className="num mt-8" style={{ fontSize: 34 }}>
          {st.days}
          <span className="small muted" style={{ fontFamily: 'Inter Variable', fontWeight: 500 }}>
            {' '}
            días
          </span>
        </div>
        <div className="tiny muted">Mejor: {st.best}</div>
      </div>
      <div className="card">
        <div className="row" style={{ ['--gap' as string]: '6px' }}>
          <Flame size={16} color="var(--gold)" />
          <span className="eyebrow">Racha semanal</span>
        </div>
        <div className="num mt-8" style={{ fontSize: 34 }}>
          {st.weeks}
          <span className="small muted" style={{ fontFamily: 'Inter Variable', fontWeight: 500 }}>
            {' '}
            sem
          </span>
        </div>
        <div className="tiny muted">Semanas con 2+ sesiones</div>
      </div>
    </div>
  );
};

const GoalsWidget = () => {
  const goals = useStore((s) => s.goals);
  const logs = useStore((s) => s.logs);
  const { records } = useDerived();
  const nav = useNavigate();
  const active = goals.filter((g) => !g.archived).slice(0, 3);
  return (
    <div className="card">
      <SectionHead title="Objetivos" action={active.length ? 'Ver todos' : undefined} to="/profile/goals" />
      {active.length === 0 ? (
        <button className="row small" style={{ color: 'var(--blue-2)', fontWeight: 600 }} onClick={() => nav('/profile/goals')}>
          <Target size={15} /> Crear un objetivo medible
        </button>
      ) : (
        <div className="stack">
          {active.map((g) => {
            const pr = goalProgress(g, logs, records);
            return (
              <div key={g.id}>
                <div className="row between small">
                  <span className="bold ellipsis">{goalTitle(g)}</span>
                  <span className="muted kbd-num">{pr.label}</span>
                </div>
                <div className="mt-4">
                  <Bar value={pr.ratio} color={pr.done ? 'var(--green)' : 'var(--blue)'} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const RecordsWidget = () => {
  const { records } = useDerived();
  const recent = records.events.filter((e) => !e.baseline && !e.key.endsWith(':volume')).slice(-3).reverse();
  return (
    <div className="card">
      <SectionHead title="Últimos récords" action="Ver todos" to="/progress/records" />
      {recent.length === 0 ? (
        <p className="small muted">Los récords aparecen al superar una marca previa en cualquier deporte.</p>
      ) : (
        <div className="stack" style={{ ['--gap' as string]: '10px' }}>
          {recent.map((r) => (
            <div key={r.key + r.date} className="row">
              <div className="ico" style={cssVar({ c: 'var(--gold)' })}>
                <Trophy size={17} />
              </div>
              <div className="grow">
                <div className="small bold ellipsis">{r.label}</div>
                <div className="tiny muted">{relativeDay(r.date)}</div>
              </div>
              <div className="num" style={{ fontSize: 20 }}>
                {fmtRecord(r.value, r.unit)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const SportsWidget = () => {
  const logs = useStore((s) => s.logs);
  const { from, to } = periodBounds('month');
  const sum = summarize(logs, from, to);
  const items = Object.entries(sum.bySport)
    .sort((a, b) => b[1].minutes - a[1].minutes)
    .map(([id, v]) => ({ label: sportById(id as never).name, value: v.minutes, color: sportById(id as never).color, icon: <SportBadge sport={id as never} /> }));
  return (
    <div className="card">
      <SectionHead title="Deportes este mes" />
      {items.length ? <HBarList items={items} format={(v) => fmtMinutes(v)} /> : <Empty title="Aún sin actividad este mes" />}
    </div>
  );
};

const CoachWidget = () => {
  const nav = useNavigate();
  const prompts = ['Sesión de 30 min en casa', 'Mejorar mi velocidad', 'Plan de 4 días'];
  return (
    <div className="card accent" style={cssVar({ c: 'var(--violet)' })}>
      <div className="row">
        <div className="ico" style={cssVar({ c: 'var(--violet)' })}>
          <BrainCircuit size={18} />
        </div>
        <div className="grow">
          <div className="h3">Smart Coach</div>
          <div className="small muted">¿Qué quieres entrenar?</div>
        </div>
      </div>
      <div className="chips mt-16">
        {prompts.map((q) => (
          <button key={q} className="chip" onClick={() => nav(`/coach?q=${encodeURIComponent(q)}`)}>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
};
