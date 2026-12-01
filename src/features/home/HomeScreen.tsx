import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Bell, BrainCircuit, ChevronRight, Clock, Dumbbell, Flame, FlaskConical, HeartPulse, Medal, Play, Plus, Settings2, Target, Trophy } from 'lucide-react';
import type { HomeWidgetId, PlannedSession } from '@/domain/types';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { RankBadge, SportArt } from '@/components/Art';
import { SportBadge, SportGlyph } from '@/components/SportIcon';
import { HBarList } from '@/components/Charts';
import { sportById, WEEKDAYS } from '@/data/catalog';
import { addDays, diffDays, relativeDay, startOfWeek, today } from '@/utils/date';
import { fmtMinutes, fmtNumber } from '@/utils/format';
import { estimateKcal, periodBounds, streak, summarize, validLogs } from '@/engine/stats';
import { loadStatus } from '@/engine/load';
import { goalProgress, goalTitle } from '@/engine/goals';
import { isValidLog } from '@/engine/validity';
import { Bar, cssVar, Empty, SectionHead, Sheet } from '@/ui/ui';
import { fmtRecord } from '@/features/progress/recordFormat';
import { challengeById } from '@/data/challenges';
import { challengeProgress } from '@/engine/challenges';
import { fmtChallenge } from '@/features/progress/ChallengesScreen';
import { useStartPlan } from '@/features/train/useStartPlan';

export const HomeScreen = () => {
  const s = useStore();
  const p = s.profile!;
  const nav = useNavigate();
  const widgets = s.settings.homeWidgets.filter((w) => w.visible);

  const blocks: Record<HomeWidgetId, () => ReactNode> = {
    today: () => <TodayWidget key="today" />,
    level: () => <LevelWidget key="level" />,
    stats: () => <StatsWidget key="stats" />,
    week: () => <WeekWidget key="week" />,
    load: () => <LoadWidget key="load" />,
    streak: () => <StreakWidget key="streak" />,
    goals: () => <GoalsWidget key="goals" />,
    records: () => <RecordsWidget key="records" />,
    sports: () => <SportsWidget key="sports" />,
    coach: () => <CoachWidget key="coach" />,
  };

  const [news, setNews] = useState(false);
  return (
    <div className="screen">
      <header className="row" style={{ marginBottom: 18, alignItems: 'flex-start' }}>
        <div className="grow">
          <h1 className="h1">Hola, {p.name} 👋</h1>
          <div className="small muted mt-4">¿Listo para darlo todo hoy?</div>
        </div>
        <button className="icon-btn plain" aria-label="Novedades" onClick={() => setNews(true)}>
          <Bell size={21} />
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
      <button className="btn ghost block mt-16 small" onClick={() => nav('/profile/settings')}>
        <Settings2 size={15} /> Personalizar inicio
      </button>
      <NewsSheet open={news} onClose={() => setNews(false)} />
    </div>
  );
};

/** Novedades: logros e hitos recientes (últimos 14 días). */
const NewsSheet = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const d = useDerived();
  const nav = useNavigate();
  const t = today();
  const ach = d.achievements.filter((a) => a.unlockedAt && diffDays(t, a.unlockedAt) <= 14);
  const prs = d.records.events.filter((e) => !e.baseline && !e.key.endsWith(':volume') && diffDays(t, e.date) <= 14).reverse();
  return (
    <Sheet open={open} onClose={onClose} title="Novedades">
      {ach.length === 0 && prs.length === 0 && <p className="small muted">Nada nuevo en las últimas dos semanas. Tus logros y récords aparecerán aquí.</p>}
      <div className="stack" style={{ ['--gap' as string]: '8px' }}>
        {ach.map((a) => (
          <button key={a.id} className="card tight row tap" onClick={() => { onClose(); nav('/progress/ranks'); }}>
            <div className="ico" style={cssVar({ c: 'var(--gold)' })}><Medal size={18} /></div>
            <div className="grow"><div className="small bold">¡Nuevo logro! {a.name}</div><div className="tiny muted">{a.description} · {relativeDay(a.unlockedAt!)}</div></div>
          </button>
        ))}
        {prs.map((r) => (
          <button key={r.key + r.date} className="card tight row tap" onClick={() => { onClose(); nav(`/train/history/${r.logId}`); }}>
            <div className="ico" style={cssVar({ c: 'var(--gold)' })}><Trophy size={18} /></div>
            <div className="grow"><div className="small bold ellipsis">{r.label}</div><div className="tiny muted">{relativeDay(r.date)}</div></div>
            <span className="num" style={{ fontSize: 18 }}>{fmtRecord(r.value, r.unit)}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
};

// ───────── Widgets ─────────

const TodayWidget = () => {
  const plans = useStore((s) => s.plans);
  const nav = useNavigate();
  const start = useStartPlan();
  const t = today();
  const todays = plans.filter((x) => x.date === t && x.status === 'planned');
  const next = plans.filter((x) => x.date >= t && x.status === 'planned').sort((a, b) => a.date.localeCompare(b.date))[0];
  const doneToday = plans.some((x) => x.date === t && x.status === 'done');
  const main: PlannedSession | undefined = todays[0] ?? next;

  if (!main)
    return (
      <div className="card">
        <div className="eyebrow">Próxima sesión</div>
        <div className="h3 mt-4">{doneToday ? 'Sesión de hoy completada' : 'Nada planificado'}</div>
        <p className="small muted mt-4">Pide una propuesta al coach o empieza un entrenamiento libre.</p>
        <div className="row mt-16">
          <button className="btn accent sm grow" onClick={() => nav('/train')}><Play size={15} /> Entrenar</button>
          <button className="btn sm grow" style={{ borderRadius: 999 }} onClick={() => nav('/coach')}><BrainCircuit size={15} /> Coach</button>
        </div>
      </div>
    );

  return (
    <div className="card">
      <button className="row" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav('/coach/calendar')}>
        <div className="grow">
          <div className="small muted">Próxima sesión</div>
          <div className="h3 mt-4" style={{ fontSize: 17 }}>{main.title}</div>
          <div className="small muted mt-4">
            {relativeDay(main.date)} · {sportById(main.sport).name} · {main.isMatch ? 'Partido' : `${main.minutes} min`}
            {todays.length > 1 ? ` · +${todays.length - 1} más hoy` : ''}
          </div>
        </div>
        <ChevronRight size={20} className="muted" />
      </button>
      {main.date === t && (
        <button className="btn accent block mt-16" onClick={() => start(main)}>
          <Play size={16} /> Empezar ahora
        </button>
      )}
    </div>
  );
};

const LevelWidget = () => {
  const d = useDerived();
  const nav = useNavigate();
  return (
    <button className="card tap" style={{ background: 'var(--hero)', overflow: 'hidden' }} onClick={() => nav('/progress/ranks')}>
      <div className="row" style={{ alignItems: 'center' }}>
        <div className="grow">
          <div className="small muted">Tu nivel actual</div>
          <div className="display mt-4" style={{ fontSize: 38 }}>{d.rank.rank.name}</div>
        </div>
        <RankBadge rank={d.rank.rank.id} size={78} />
      </div>
      <div className="bar gold mt-16" style={{ height: 7 }}>
        <span style={{ width: `${d.level.progress * 100}%` }} />
      </div>
      <div className="row between mt-8">
        <span>
          <span className="num" style={{ fontSize: 26 }}>{d.level.level}</span>
          <span className="small muted"> nivel · {fmtNumber(d.level.into)} / {fmtNumber(d.level.needed)} XP</span>
        </span>
        <span className="tiny muted kbd-num">{fmtNumber(d.xp.total)} XP</span>
      </div>
    </button>
  );
};

const StatsWidget = () => {
  const logs = useStore((s) => s.logs);
  const weight = useStore((s) => s.profile?.weightKg);
  const valid = validLogs(logs);
  const kcal = weight ? valid.reduce((s, l) => s + estimateKcal(l, weight), 0) : 0;
  const hours = valid.reduce((s, l) => s + l.durationMin, 0) / 60;
  const tile = (icon: React.ReactNode, value: string, label: string) => (
    <div className="card center" style={{ padding: '16px 10px' }}>
      <div style={{ display: 'grid', placeItems: 'center' }}>{icon}</div>
      <div className="num mt-8" style={{ fontSize: 30 }}>{value}</div>
      <div className="tiny muted mt-4">{label}</div>
    </div>
  );
  const compact = (n: number) => (n >= 10000 ? `${fmtNumber(n / 1000, 1)}k` : fmtNumber(n));
  return (
    <div className="grid-2">
      {tile(<Dumbbell size={24} color="var(--blue-2)" />, fmtNumber(valid.length), 'Entrenamientos')}
      {weight ? tile(<Flame size={24} color="var(--orange)" />, compact(kcal), 'Calorías (estim.)') : tile(<Clock size={24} color="var(--cyan)" />, fmtNumber(hours, 0), 'Horas entrenadas')}
    </div>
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
  const { from, to } = periodBounds('week');
  const week = summarize(logs, from, to).sessions;
  const active = st.days > 0 || week > 0;
  return (
    <SportArt sport="gym" photo="streak" height={128}>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div className="grow">
          <div className="h3" style={{ color: '#fff' }}>{active ? 'Sigue así 📈' : 'Vuelve a la acción'}</div>
          <div className="tiny" style={{ color: 'rgba(255,255,255,.7)' }}>{active ? 'Tu progreso no se detiene' : 'Una sesión hoy reactiva tu racha'}</div>
        </div>
        <div className="center" style={{ color: '#fff' }}>
          <div className="row" style={{ ['--gap' as string]: '4px', justifyContent: 'center' }}><Flame size={15} color="var(--orange)" /><span className="num" style={{ fontSize: 24 }}>{st.days}</span></div>
          <div className="tiny" style={{ color: 'rgba(255,255,255,.65)' }}>días</div>
        </div>
        <div className="center" style={{ color: '#fff', marginLeft: 14 }}>
          <div className="num" style={{ fontSize: 24 }}>{st.weeks}</div>
          <div className="tiny" style={{ color: 'rgba(255,255,255,.65)' }}>semanas</div>
        </div>
      </div>
    </SportArt>
  );
};

const GoalsWidget = () => {
  const goals = useStore((s) => s.goals);
  const logs = useStore((s) => s.logs);
  const { records } = useDerived();
  const nav = useNavigate();
  const active = goals.filter((g) => !g.archived).slice(0, 3);
  const challenges = useStore((s) => s.challenges)
    .map((c) => ({ c, def: challengeById(c.id) }))
    .filter((x) => x.def)
    .map((x) => ({ ...x, pr: challengeProgress(x.def!, x.c.joinedAt, logs) }))
    .filter((x) => x.pr.status === 'active')
    .slice(0, 2);
  return (
    <div className="card">
      <SectionHead title="Objetivos y retos" action={active.length ? 'Ver todos' : 'Retos'} to={active.length ? '/profile/goals' : '/progress/challenges'} />
      {challenges.map(({ c, def, pr }) => (
        <button key={c.id + c.joinedAt} style={{ width: '100%', textAlign: 'left', marginBottom: 12 }} onClick={() => nav('/progress/challenges')}>
          <div className="row between small">
            <span className="bold ellipsis">Reto: {def!.name}</span>
            <span className="muted kbd-num">{fmtChallenge(def!, pr.current)} / {fmtChallenge(def!, pr.target)} · {pr.daysLeft} d</span>
          </div>
          <div className="mt-4"><Bar value={pr.ratio} color="var(--accent)" /></div>
        </button>
      ))}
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
