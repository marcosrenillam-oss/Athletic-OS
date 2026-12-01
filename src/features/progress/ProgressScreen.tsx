import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ChevronLeft, ChevronRight, History, PersonStanding, Trophy } from 'lucide-react';
import type { MuscleId, WorkoutLog } from '@/domain/types';
import { useStore } from '@/store/store';
import { periodBounds, series, summarize, type Period } from '@/engine/stats';
import { countWorkingSets, distanceKm, e1rm, logVolume, muscleSets, workingSets } from '@/engine/metrics';
import { exerciseName, getExercise } from '@/engine/exerciseLookup';
import { isValidLog } from '@/engine/validity';
import { BarChart, HBarList, LineChart } from '@/components/Charts';
import { SportBadge } from '@/components/SportIcon';
import { muscleById, sportById } from '@/data/catalog';
import { cssVar, Chip, Empty, SectionHead, Segmented, TopBar } from '@/ui/ui';
import { formatDate, monthName } from '@/utils/date';
import { fmtMinutes, fmtNumber, fmtVolume } from '@/utils/format';

type Metric = 'sessions' | 'minutes' | 'volume' | 'distance' | 'sets';
const METRICS: { id: Metric; label: string; fn: (l: WorkoutLog) => number; fmt: (v: number) => string }[] = [
  { id: 'sessions', label: 'Sesiones', fn: () => 1, fmt: (v) => String(v) },
  { id: 'minutes', label: 'Tiempo', fn: (l) => l.durationMin, fmt: (v) => fmtMinutes(v) },
  { id: 'volume', label: 'Volumen', fn: logVolume, fmt: (v) => fmtVolume(v) },
  { id: 'sets', label: 'Series', fn: countWorkingSets, fmt: (v) => String(v) },
  { id: 'distance', label: 'Distancia', fn: (l) => (l.sport === 'cycling' ? 0 : distanceKm(l)), fmt: (v) => `${fmtNumber(v, 1)} km` },
];

const delta = (cur: number, prev: number) => {
  if (!prev) return null;
  const d = Math.round(((cur - prev) / prev) * 100);
  return d;
};

export const ProgressScreen = () => {
  const logs = useStore((s) => s.logs);
  const profile = useStore((s) => s.profile)!;
  const nav = useNavigate();
  const [period, setPeriod] = useState<Period>('week');
  const [offset, setOffset] = useState(0);
  const [metric, setMetric] = useState<Metric>('sessions');
  const b = periodBounds(period, undefined, offset);
  const pb = periodBounds(period, undefined, offset - 1);
  const cur = summarize(logs, b.from, b.to, profile.weightKg);
  const prev = summarize(logs, pb.from, pb.to, profile.weightKg);
  const m = METRICS.find((x) => x.id === metric)!;
  const chart = series(logs, period === 'week' ? 'week' : 'month', 12, m.fn, b.to);

  const label = period === 'week' ? `${formatDate(b.from)} – ${formatDate(b.to)}` : period === 'month' ? `${monthName(b.from)} ${b.from.slice(0, 4)}` : b.from.slice(0, 4);

  // Músculos trabajados en el periodo
  const muscles = useMemo(() => {
    const acc: Partial<Record<MuscleId, number>> = {};
    for (const l of logs) if (l.date >= b.from && l.date <= b.to && isValidLog(l)) for (const [k, v] of Object.entries(muscleSets(l))) acc[k as MuscleId] = (acc[k as MuscleId] ?? 0) + v;
    return Object.entries(acc).sort((x, y) => y[1] - x[1]).slice(0, 6);
  }, [logs, b.from, b.to]);

  // Ejercicios con carga registrada (para la evolución de fuerza)
  const trained = useMemo(() => {
    const count: Record<string, number> = {};
    for (const l of logs) for (const e of l.gym?.exercises ?? []) if (workingSets(e).some((s) => (s.weightKg ?? 0) > 0)) count[e.exerciseId] = (count[e.exerciseId] ?? 0) + 1;
    return Object.entries(count).filter(([, n]) => n >= 2).sort((a, b2) => b2[1] - a[1]).map(([id]) => id);
  }, [logs]);
  const [exId, setExId] = useState<string | null>(null);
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
        const top = Math.max(...sets.map((s) => s.weightKg ?? 0));
        return { label: `${Number(l.date.slice(8))}/${Number(l.date.slice(5, 7))}`, value: Math.round(best * 10) / 10, detail: `Carga máx. ${top} kg · ${sets.length} series` };
      });
  }, [logs, selEx]);

  if (!logs.length)
    return (
      <div className="screen">
        <TopBar title="Progreso" />
        <Empty icon={<Trophy size={22} />} title="Tu progreso empieza aquí" text="Registra entrenamientos y verás tu evolución, récords, mapa muscular y rangos. Nada se inventa: todo sale de tus datos." action={<button className="btn primary" onClick={() => nav('/train')}>Registrar un entrenamiento</button>} />
      </div>
    );

  const tiles: [string, string, number | null][] = [
    ['Sesiones', String(cur.sessions), delta(cur.sessions, prev.sessions)],
    ['Tiempo', fmtMinutes(cur.minutes), delta(cur.minutes, prev.minutes)],
    ['Volumen', fmtVolume(cur.volumeKg), delta(cur.volumeKg, prev.volumeKg)],
    ['Distancia', `${fmtNumber(cur.distanceKm, 1)} km`, delta(cur.distanceKm, prev.distanceKm)],
    ['Días activos', String(cur.activeDays), delta(cur.activeDays, prev.activeDays)],
    [profile.weightKg ? 'Kcal (estim.)' : 'Series', profile.weightKg ? fmtNumber(cur.kcal) : String(cur.sets), profile.weightKg ? delta(cur.kcal, prev.kcal) : delta(cur.sets, prev.sets)],
  ];

  return (
    <div className="screen">
      <TopBar title="Progreso" />
      <Segmented value={period} onChange={(p) => { setPeriod(p); setOffset(0); }} options={[{ id: 'week', label: 'Semana' }, { id: 'month', label: 'Mes' }, { id: 'year', label: 'Año' }]} />
      <div className="row between mt-16">
        <button className="icon-btn sm" aria-label="Periodo anterior" onClick={() => setOffset(offset - 1)}><ChevronLeft size={18} /></button>
        <span className="small bold" style={{ textTransform: 'capitalize' }}>{label}</span>
        <button className="icon-btn sm" aria-label="Periodo siguiente" disabled={offset >= 0} onClick={() => setOffset(Math.min(0, offset + 1))} style={{ opacity: offset >= 0 ? 0.4 : 1 }}><ChevronRight size={18} /></button>
      </div>
      <div className="grid-3 mt-16">
        {tiles.map(([l, v, d]) => (
          <div key={l} className="card tight">
            <div className="num" style={{ fontSize: 22 }}>{v}</div>
            <div className="tiny muted mt-4">{l}</div>
            {d !== null && (offset < 0 || cur.sessions > 0) && <div className="tiny bold mt-4" style={{ color: d >= 0 ? 'var(--green)' : 'var(--orange)' }}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)}%</div>}
          </div>
        ))}
      </div>
      {(offset < 0 || cur.sessions > 0) && <p className="tiny muted mt-8">Comparado con {period === 'week' ? 'la semana' : period === 'month' ? 'el mes' : 'el año'} anterior.</p>}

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

      {trained.length > 0 && (
        <div className="section">
          <SectionHead title="Evolución de fuerza" />
          <div className="chips scroll" style={{ marginBottom: 10 }}>
            {trained.slice(0, 10).map((id) => <Chip key={id} small on={selEx === id} onClick={() => setExId(id)}>{exerciseName(id)}</Chip>)}
          </div>
          <button className="card tap" onClick={() => nav(`/train/exercise/${selEx}`)}>
            <div className="tiny muted">1RM estimado (kg) · {getExercise(selEx)?.name}</div>
            <LineChart data={strength} format={(v) => `${v} kg`} />
          </button>
        </div>
      )}

      {Object.keys(cur.bySport).length > 0 && (
        <div className="section">
          <SectionHead title="Actividad por deporte" />
          <div className="card">
            <HBarList
              format={(v) => fmtMinutes(v)}
              items={Object.entries(cur.bySport).sort((a, c) => c[1].minutes - a[1].minutes).map(([id, v]) => ({ label: `${sportById(id as never).name} · ${v.sessions}`, value: v.minutes, color: sportById(id as never).color, icon: <SportBadge sport={id as never} /> }))}
            />
          </div>
        </div>
      )}

      {muscles.length > 0 && (
        <div className="section">
          <SectionHead title="Series por grupo muscular" action="Mapa muscular" to="/progress/body" />
          <div className="card">
            <HBarList format={(v) => `${fmtNumber(v, 1)} series`} items={muscles.map(([id, v]) => ({ label: muscleById(id as MuscleId).name, value: v, color: 'var(--blue)' }))} />
          </div>
        </div>
      )}

      <div className="section grid-2">
        {[
          { icon: Trophy, label: 'Récords', to: '/progress/records', c: 'var(--gold)' },
          { icon: PersonStanding, label: 'Mapa muscular', to: '/progress/body', c: 'var(--blue)' },
          { icon: Award, label: 'Rangos y logros', to: '/progress/ranks', c: 'var(--violet)' },
          { icon: History, label: 'Historial', to: '/train/history', c: 'var(--cyan)' },
        ].map(({ icon: Icon, label: l, to, c }) => (
          <button key={to} className="card tap tight row" onClick={() => nav(to)}>
            <div className="ico" style={cssVar({ c })}><Icon size={18} /></div>
            <span className="small bold">{l}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
