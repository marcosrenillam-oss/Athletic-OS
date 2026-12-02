import { logMuscleLoad } from '@/engine/muscles';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ChevronLeft, ChevronRight, Clock, Dumbbell, Flag, Users, Flame, History, PersonStanding, Route, Trophy } from 'lucide-react';
import type { MuscleId, WorkoutLog } from '@/domain/types';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { periodBounds, series, summarize, type Period } from '@/engine/stats';
import { countWorkingSets, distanceKm, e1rm, logVolume, workingSets } from '@/engine/metrics';
import { exerciseName, getExercise } from '@/engine/exerciseLookup';
import { isValidLog } from '@/engine/validity';
import { BarChart, HBarList, LineChart } from '@/components/Charts';
import { SportBadge } from '@/components/SportIcon';
import { muscleById, sportById } from '@/data/catalog';
import { Chip, Empty, Ring, SectionHead, Segmented, TopBar } from '@/ui/ui';
import { daysInMonth, formatDate, monthName } from '@/utils/date';
import { fmtMinutes, fmtNumber, fmtPace, fmtVolume, fmtW, weightUnit } from '@/utils/format';
import { fmtRecord } from './recordFormat';

type Metric = 'sessions' | 'minutes' | 'volume' | 'distance' | 'sets';
const METRICS: { id: Metric; label: string; fn: (l: WorkoutLog) => number; fmt: (v: number) => string }[] = [
  { id: 'sessions', label: 'Sesiones', fn: () => 1, fmt: (v) => String(v) },
  { id: 'minutes', label: 'Tiempo', fn: (l) => l.durationMin, fmt: (v) => fmtMinutes(v) },
  { id: 'volume', label: 'Volumen', fn: logVolume, fmt: (v) => fmtVolume(v) },
  { id: 'sets', label: 'Series', fn: countWorkingSets, fmt: (v) => String(v) },
  { id: 'distance', label: 'Distancia', fn: (l) => (l.sport === 'cycling' ? 0 : distanceKm(l)), fmt: (v) => `${fmtNumber(v, 1)} km` },
];

const pct = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : null);
const compact = (n: number) => (n >= 10000 ? `${fmtNumber(n / 1000, 1)}k` : fmtNumber(n));

const Delta = ({ d }: { d: number | null }) =>
  d === null ? null : (
    <span className="tiny bold" style={{ color: d >= 0 ? 'var(--accent)' : 'var(--orange)' }}>
      {d >= 0 ? '+' : ''}
      {d}%
    </span>
  );

export const ProgressScreen = () => {
  const logs = useStore((s) => s.logs);
  const profile = useStore((s) => s.profile)!;
  const { records } = useDerived();
  const nav = useNavigate();
  const [period, setPeriod] = useState<Period>('week');
  const [offset, setOffset] = useState(0);
  const [tab, setTab] = useState<'general' | 'strength' | 'cardio'>('general');
  const [metric, setMetric] = useState<Metric>('sessions');
  const [exId, setExId] = useState<string | null>(null);

  const b = periodBounds(period, undefined, offset);
  const pb = periodBounds(period, undefined, offset - 1);
  const cur = summarize(logs, b.from, b.to, profile.weightKg);
  const prev = summarize(logs, pb.from, pb.to, profile.weightKg);
  const showDelta = offset < 0 || cur.sessions > 0;
  const m = METRICS.find((x) => x.id === metric)!;
  const chart = series(logs, period === 'week' ? 'week' : 'month', 12, m.fn, b.to);
  const label = period === 'week' ? `${formatDate(b.from)} – ${formatDate(b.to)}` : period === 'month' ? `${monthName(b.from)} ${b.from.slice(0, 4)}` : b.from.slice(0, 4);

  // Cumplimiento: sesiones válidas frente al objetivo de días disponibles del perfil
  const perWeek = Math.max(1, profile.availableDays.length);
  const weeks = period === 'week' ? 1 : period === 'month' ? daysInMonth(b.from) / 7 : 52;
  const target = Math.round(perWeek * weeks);
  const compliance = Math.min(1, cur.sessions / target);

  const muscles = useMemo(() => {
    const acc: Partial<Record<MuscleId, number>> = {};
    for (const l of logs) if (l.date >= b.from && l.date <= b.to && isValidLog(l)) for (const [k, v] of Object.entries(logMuscleLoad(l))) acc[k as MuscleId] = (acc[k as MuscleId] ?? 0) + v;
    return Object.entries(acc).sort((x, y) => y[1] - x[1]).slice(0, 6);
  }, [logs, b.from, b.to]);

  const trained = useMemo(() => {
    const count: Record<string, number> = {};
    for (const l of logs) for (const e of l.gym?.exercises ?? []) if (workingSets(e).some((s) => (s.weightKg ?? 0) > 0)) count[e.exerciseId] = (count[e.exerciseId] ?? 0) + 1;
    return Object.entries(count).filter(([, n]) => n >= 2).sort((a, c) => c[1] - a[1]).map(([id]) => id);
  }, [logs]);
  const selEx = exId ?? trained[0];
  const strength = useMemo(() => {
    if (!selEx) return [];
    return logs
      .filter((l) => isValidLog(l) && l.gym?.exercises.some((e) => e.exerciseId === selEx))
      .sort((a, c) => a.startedAt.localeCompare(c.startedAt))
      .slice(-16)
      .map((l) => {
        const sets = l.gym!.exercises.filter((e) => e.exerciseId === selEx).flatMap(workingSets);
        const best = Math.max(...sets.map((s) => e1rm(s.weightKg ?? 0, s.reps ?? 0)));
        return { label: `${Number(l.date.slice(8))}/${Number(l.date.slice(5, 7))}`, value: Math.round(best * 10) / 10, detail: `${formatDate(l.date, { year: true })} · carga máx. ${fmtW(Math.max(...sets.map((s) => s.weightKg ?? 0)))}` };
      });
  }, [logs, selEx]);
  const strengthDelta = strength.length > 1 && strength[0].value ? Math.round(((strength[strength.length - 1].value - strength[0].value) / strength[0].value) * 100) : null;

  const runs = useMemo(
    () =>
      logs
        .filter((l) => l.run && l.run.distanceKm >= 1 && isValidLog(l))
        .sort((a, c) => a.startedAt.localeCompare(c.startedAt))
        .slice(-14)
        .map((l) => ({ label: `${Number(l.date.slice(8))}/${Number(l.date.slice(5, 7))}`, value: Math.round(l.run!.durationSec / l.run!.distanceKm), detail: `${fmtNumber(l.run!.distanceKm, 1)} km · ${formatDate(l.date, { year: true })}` })),
    [logs],
  );

  const bestLifts = Object.values(records.best).filter((r) => r.key.endsWith(':weight')).sort((a, c) => c.value - a.value).slice(0, 5);
  const cardioRecords = Object.values(records.best).filter((r) => ['run:', 'swim:', 'bike:'].some((k) => r.key.startsWith(k)));

  if (!logs.length)
    return (
      <div className="screen">
        <TopBar title="Tu progreso" />
        <Empty icon={<Trophy size={22} />} title="Tu progreso empieza aquí" text="Registra entrenamientos y verás tu evolución, récords, mapa muscular y rangos. Nada se inventa: todo sale de tus datos." action={<button className="btn primary" onClick={() => nav('/train')}>Registrar un entrenamiento</button>} />
      </div>
    );

  return (
    <div className="screen">
      <TopBar title="Tu progreso" />
      <Segmented value={period} onChange={(p) => { setPeriod(p); setOffset(0); }} options={[{ id: 'week', label: 'Semana' }, { id: 'month', label: 'Mes' }, { id: 'year', label: 'Año' }]} />
      <div className="row between mt-16">
        <button className="icon-btn sm plain" aria-label="Periodo anterior" onClick={() => setOffset(offset - 1)}><ChevronLeft size={18} /></button>
        <span className="small bold" style={{ textTransform: 'capitalize' }}>{label}</span>
        <button className="icon-btn sm plain" aria-label="Periodo siguiente" disabled={offset >= 0} onClick={() => setOffset(Math.min(0, offset + 1))} style={{ opacity: offset >= 0 ? 0.3 : 1 }}><ChevronRight size={18} /></button>
      </div>

      <div style={{ display: 'grid', placeItems: 'center', margin: '14px 0 18px' }}>
        <Ring value={compliance} size={170} stroke={12} gradient={['#3ddc84', '#a6ee4a']}>
          <div className="center">
            <div className="num" style={{ fontSize: 46 }}>
              {Math.round(compliance * 100)}
              <span style={{ fontSize: 24 }}>%</span>
            </div>
            <div className="small text-2">Cumplimiento</div>
            <div className="tiny muted">{cur.sessions} de {target} sesiones</div>
          </div>
        </Ring>
      </div>

      <div className="grid-3">
        {[
          { icon: <Dumbbell size={20} color="var(--blue-2)" />, v: String(cur.sessions), l: 'Entrenos', d: pct(cur.sessions, prev.sessions) },
          profile.weightKg
            ? { icon: <Flame size={20} color="var(--orange)" />, v: compact(cur.kcal), l: 'Calorías', d: pct(cur.kcal, prev.kcal) }
            : { icon: <Route size={20} color="var(--orange)" />, v: `${fmtNumber(cur.distanceKm, 1)}`, l: 'Km', d: pct(cur.distanceKm, prev.distanceKm) },
          { icon: <Clock size={20} color="var(--cyan)" />, v: cur.minutes >= 60 ? `${fmtNumber(cur.minutes / 60, 1)}h` : `${cur.minutes}m`, l: 'Tiempo', d: pct(cur.minutes, prev.minutes) },
        ].map((t) => (
          <div key={t.l} className="card tight center">
            <div style={{ display: 'grid', placeItems: 'center' }}>{t.icon}</div>
            <div className="num mt-8" style={{ fontSize: 26 }}>{t.v}</div>
            <div className="tiny muted mt-4">{t.l}</div>
            {showDelta && <Delta d={t.d} />}
          </div>
        ))}
      </div>

      {strength.length > 1 && (
        <button className="card tap section" onClick={() => setTab('strength')}>
          <div className="row between">
            <span className="h3">Evolución de fuerza</span>
            {strengthDelta !== null && <span className="tag" style={{ background: 'var(--seg-on)', color: 'var(--seg-on-ink)' }}>{strengthDelta >= 0 ? '+' : ''}{strengthDelta}%</span>}
          </div>
          <div className="tiny muted mt-4">1RM estimado · {getExercise(selEx)?.name}</div>
          <LineChart data={strength} color="var(--cyan)" format={(v) => fmtW(v)} />
        </button>
      )}

      <div className="section">
        <Segmented value={tab} onChange={setTab} options={[{ id: 'general', label: 'General' }, { id: 'strength', label: 'Fuerza' }, { id: 'cardio', label: 'Cardio' }]} />
      </div>

      {tab === 'general' && (
        <>
          <div className="section">
            <SectionHead title="Evolución" />
            <div className="chips scroll" style={{ marginBottom: 10 }}>
              {METRICS.map((x) => <Chip key={x.id} small on={metric === x.id} onClick={() => setMetric(x.id)}>{x.label}</Chip>)}
            </div>
            <div className="card">
              <div className="tiny muted">{m.label} por {period === 'week' ? 'semana (12 semanas)' : 'mes (12 meses)'}</div>
              <BarChart data={chart.map((p) => ({ label: p.label, value: p.value }))} format={m.fmt} />
            </div>
          </div>
          {Object.keys(cur.bySport).length > 0 && (
            <div className="section">
              <SectionHead title="Actividad por deporte" />
              <div className="card">
                <HBarList format={(v) => fmtMinutes(v)} items={Object.entries(cur.bySport).sort((a, c) => c[1].minutes - a[1].minutes).map(([id, v]) => ({ label: `${sportById(id as never).name} · ${v.sessions}`, value: v.minutes, color: sportById(id as never).color, icon: <SportBadge sport={id as never} /> }))} />
              </div>
            </div>
          )}
          {muscles.length > 0 && (
            <div className="section">
              <SectionHead title="Trabajo por músculo" action="Ver músculos" to="/muscles" />
              <div className="card">
                <HBarList format={(v) => `${fmtNumber(v, 1)} series eq.`} items={muscles.map(([id, v]) => ({ label: muscleById(id as MuscleId).name, value: v, color: 'var(--blue)' }))} />
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'strength' && (
        <>
          <div className="grid-2 section">
            <div className="card">
              <div className="small muted">Volumen total</div>
              <div className="num mt-8" style={{ fontSize: 30 }}>{fmtVolume(cur.volumeKg)}</div>
              {showDelta && <Delta d={pct(cur.volumeKg, prev.volumeKg)} />}
            </div>
            <div className="card">
              <div className="small muted">Series efectivas</div>
              <div className="num mt-8" style={{ fontSize: 30 }}>{cur.sets}</div>
              {showDelta && <Delta d={pct(cur.sets, prev.sets)} />}
            </div>
          </div>
          {bestLifts.length > 0 && (
            <div className="section">
              <SectionHead title="Mejores marcas" action="Ver todas" to="/progress/records" />
              <div className="list">
                {bestLifts.map((r) => (
                  <button key={r.key} className="list-row" style={{ minHeight: 48 }} onClick={() => nav(`/train/exercise/${r.exerciseId}`)}>
                    <Dumbbell size={16} className="muted" />
                    <span className="grow small">{exerciseName(r.exerciseId!)}</span>
                    <span className="num" style={{ fontSize: 18 }}>{fmtRecord(r.value, r.unit)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {trained.length > 0 && (
            <div className="section">
              <SectionHead title="Fuerza por ejercicio" />
              <div className="chips scroll" style={{ marginBottom: 10 }}>
                {trained.slice(0, 10).map((id) => <Chip key={id} small on={selEx === id} onClick={() => setExId(id)}>{exerciseName(id)}</Chip>)}
              </div>
              <button className="card tap" onClick={() => nav(`/train/exercise/${selEx}`)}>
                <div className="tiny muted">1RM estimado ({weightUnit()})</div>
                <LineChart data={strength} color="var(--cyan)" format={(v) => fmtW(v)} />
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'cardio' && (
        <>
          <div className="grid-2 section">
            <div className="card">
              <div className="small muted">Distancia (run + nado)</div>
              <div className="num mt-8" style={{ fontSize: 30 }}>{fmtNumber(cur.distanceKm, 1)} km</div>
              {showDelta && <Delta d={pct(cur.distanceKm, prev.distanceKm)} />}
            </div>
            <div className="card">
              <div className="small muted">Tiempo total</div>
              <div className="num mt-8" style={{ fontSize: 30 }}>{fmtMinutes(cur.minutes)}</div>
              {showDelta && <Delta d={pct(cur.minutes, prev.minutes)} />}
            </div>
          </div>
          {runs.length > 1 && (
            <div className="section">
              <SectionHead title="Ritmo de carrera" />
              <div className="card">
                <div className="tiny muted">Ritmo medio por salida (menos es mejor)</div>
                <LineChart data={runs} color="var(--orange)" format={(v) => fmtPace(v)} />
              </div>
            </div>
          )}
          <div className="section">
            <SectionHead title="Mejores marcas" action="Ver todas" to="/progress/records" />
            {cardioRecords.length ? (
              <div className="list">
                {cardioRecords.map((r) => (
                  <div key={r.key} className="list-row" style={{ minHeight: 48 }}>
                    <SportBadge sport={r.sport} />
                    <span className="grow small">{r.label}</span>
                    <span className="num" style={{ fontSize: 18 }}>{fmtRecord(r.value, r.unit)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">Registra carreras, nado o bici para ver tus marcas.</p>
            )}
          </div>
        </>
      )}

      <div className="section grid-2">
        {[
          { icon: PersonStanding, label: 'Músculos', to: '/muscles', c: 'var(--blue-2)' },
          { icon: Award, label: 'Rangos y logros', to: '/progress/ranks', c: 'var(--gold)' },
          { icon: Trophy, label: 'Récords', to: '/progress/records', c: 'var(--gold)' },
          { icon: Flag, label: 'Retos', to: '/progress/challenges', c: 'var(--accent)' },
          { icon: Users, label: 'Amigos', to: '/friends', c: 'var(--blue-2)' },
          { icon: History, label: 'Historial', to: '/train/history', c: 'var(--cyan)' },
        ].map(({ icon: Icon, label: l, to, c }) => (
          <button key={to} className="card tap tight row" onClick={() => nav(to)}>
            <Icon size={19} color={c} />
            <span className="small bold">{l}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
