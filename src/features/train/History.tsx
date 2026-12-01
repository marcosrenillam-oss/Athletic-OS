import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, History as HistoryIcon, Pencil, Repeat, Share2, Trash2, Trophy, Zap } from 'lucide-react';
import { shareCard } from '@/features/social/share';
import type { SportId, WorkoutLog } from '@/domain/types';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { SPORTS, sportById, RUN_TYPES, SWIM_STROKES, FOOTBALL_FOCUS } from '@/data/catalog';
import { SportBadge } from '@/components/SportIcon';
import { getExercise } from '@/engine/exerciseLookup';
import { checkValidity } from '@/engine/validity';
import { countWorkingSets, logVolume, workingSets } from '@/engine/metrics';
import { prsForLog } from '@/engine/records';
import { estimateKcal } from '@/engine/stats';
import { Chip, confirmAction, cssVar, Empty, Field, Sheet, Stepper, toast, TopBar } from '@/ui/ui';
import { formatDate, monthName } from '@/utils/date';
import { fmtDuration, fmtMinutes, fmtNumber, fmtPace, fmtVolume, fmtW } from '@/utils/format';
import { fmtRecord } from '@/features/progress/recordFormat';
import { useStartTemplate } from './useStartPlan';

export const logSubtitle = (l: WorkoutLog) => {
  if (l.gym) return `${countWorkingSets(l)} series · ${fmtVolume(logVolume(l))}`;
  if (l.run) return `${fmtNumber(l.run.distanceKm, 2)} km · ${fmtPace(l.run.durationSec / l.run.distanceKm)}`;
  if (l.swim) return `${fmtNumber(l.swim.distanceM)} m · ${fmtPace(l.swim.durationSec / (l.swim.distanceM / 100), '/100m')}`;
  if (l.cycling) return `${fmtNumber(l.cycling.distanceKm, 1)} km`;
  if (l.football) return l.football.kind === 'match' ? `${l.football.minutes}' · ${l.football.goals} G · ${l.football.assists} A` : `Entrenamiento · ${l.football.minutes}'`;
  return fmtMinutes(l.durationMin);
};

export const HistoryScreen = () => {
  const logs = useStore((s) => s.logs);
  const [sport, setSport] = useState<SportId | null>(null);
  const nav = useNavigate();
  const groups = useMemo(() => {
    const sorted = logs.filter((l) => !sport || l.sport === sport).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const out: { key: string; label: string; items: WorkoutLog[] }[] = [];
    for (const l of sorted) {
      const key = l.date.slice(0, 7);
      if (out[out.length - 1]?.key !== key) out.push({ key, label: `${monthName(l.date)} ${l.date.slice(0, 4)}`, items: [] });
      out[out.length - 1].items.push(l);
    }
    return out;
  }, [logs, sport]);
  const used = SPORTS.filter((s) => logs.some((l) => l.sport === s.id));
  return (
    <div className="screen">
      <TopBar back title="Historial" />
      {used.length > 1 && (
        <div className="chips scroll" style={{ marginBottom: 14 }}>
          <Chip on={!sport} onClick={() => setSport(null)}>Todo</Chip>
          {used.map((s) => <Chip key={s.id} on={sport === s.id} color={s.color} onClick={() => setSport(s.id)}>{s.name}</Chip>)}
        </div>
      )}
      {groups.length === 0 ? (
        <Empty icon={<HistoryIcon size={22} />} title="Aún no hay entrenamientos" text="Todo lo que registres aparecerá aquí, disponible sin conexión." action={<button className="btn primary" onClick={() => nav('/train')}>Entrenar</button>} />
      ) : (
        groups.map((g) => (
          <div key={g.key} style={{ marginBottom: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 8, textTransform: 'uppercase' }}>{g.label} · {g.items.length}</div>
            <div className="list">
              {g.items.map((l) => (
                <button key={l.id} className="list-row" onClick={() => nav(`/train/history/${l.id}`)}>
                  <SportBadge sport={l.sport} />
                  <div className="grow">
                    <div className="bold small ellipsis">{l.title}</div>
                    <div className="tiny muted ellipsis">{formatDate(l.date, { weekday: true })} · {logSubtitle(l)}</div>
                  </div>
                  <ChevronRight size={16} className="chev" />
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export const LogDetail = () => {
  const { id = '' } = useParams();
  const st = useStore();
  const log = st.logs.find((l) => l.id === id);
  const d = useDerived();
  const nav = useNavigate();
  const start = useStartTemplate();
  const [edit, setEdit] = useState(false);
  if (!log) return <Navigate to="/train/history" replace />;
  const v = checkValidity(log);
  const prs = prsForLog(d.records, log.id);
  const xp = d.xp.breakdown.find((b) => b.logId === log.id);
  const def = sportById(log.sport);
  const kcal = estimateKcal(log, st.profile?.weightKg);

  const stats: [string, string][] = [['Duración', fmtMinutes(log.durationMin)], ['RPE', log.rpe ? String(log.rpe) : '—']];
  if (log.gym) stats.push(['Series', String(countWorkingSets(log))], ['Volumen', fmtVolume(logVolume(log))]);
  if (log.run) stats.push(['Distancia', `${fmtNumber(log.run.distanceKm, 2)} km`], ['Ritmo', fmtPace(log.run.durationSec / log.run.distanceKm)], ['Tiempo', fmtDuration(log.run.durationSec)], ['Tipo', RUN_TYPES.find((r) => r.id === log.run!.type)?.name ?? '']);
  if (log.swim) stats.push(['Distancia', `${fmtNumber(log.swim.distanceM)} m`], ['Ritmo', fmtPace(log.swim.durationSec / (log.swim.distanceM / 100), '/100m')], ['Estilo', SWIM_STROKES.find((s) => s.id === log.swim!.stroke)?.name ?? ''], ['Piscina', log.swim.poolLengthM ? `${log.swim.poolLengthM} m` : 'Aguas abiertas']);
  if (log.cycling) stats.push(['Distancia', `${fmtNumber(log.cycling.distanceKm, 1)} km`], ['Velocidad', `${fmtNumber(log.cycling.distanceKm / (log.cycling.durationSec / 3600), 1)} km/h`], ['Desnivel', `${log.cycling.elevationM ?? 0} m`]);
  if (log.football) {
    const f = log.football;
    stats.push(['Minutos', `${f.minutes}'`]);
    if (f.kind === 'match') stats.push(['Goles', String(f.goals)], ['Asistencias', String(f.assists)], ['Resultado', `${f.scoreFor ?? 0} - ${f.scoreAgainst ?? 0}`]);
  }
  if (kcal) stats.push(['Kcal (estim.)', fmtNumber(kcal)]);

  return (
    <div className="screen">
      <TopBar back title={log.title} right={<SportBadge sport={log.sport} />} />
      <div className="small muted" style={{ marginTop: -8, marginBottom: 14 }}>
        {def.name} · {formatDate(log.date, { weekday: true, year: true })} · {log.startedAt.slice(11, 16)}
      </div>

      <div className="grid-2">
        {stats.map(([l, val]) => (
          <div key={l} className="card tight">
            <div className="tiny muted">{l}</div>
            <div className="num mt-4" style={{ fontSize: 22 }}>{val}</div>
          </div>
        ))}
      </div>

      <div className="card mt-16 row" style={v.valid ? cssVar({ c: 'var(--blue)' }) : undefined}>
        <div className="ico" style={cssVar({ c: v.valid ? 'var(--blue)' : 'var(--muted)' })}><Zap size={18} /></div>
        <div className="grow">
          {v.valid && xp ? (
            <>
              <div className="bold">+{xp.total} XP</div>
              <div className="tiny muted">Base {xp.base} · trabajo {xp.work} · récords {xp.records}{xp.total < xp.base + xp.work + xp.records ? ' · ajustado por tope diario' : ''}</div>
            </>
          ) : (
            <>
              <div className="bold">No suma XP</div>
              <div className="tiny muted">{v.reason}</div>
            </>
          )}
        </div>
      </div>

      {prs.length > 0 && (
        <div className="card accent mt-16" style={cssVar({ c: 'var(--gold)' })}>
          <div className="row"><Trophy size={18} color="var(--gold)" /><div className="h3">{prs.length === 1 ? 'Récord personal' : `${prs.length} récords personales`}</div></div>
          <div className="stack mt-8" style={{ ['--gap' as string]: '6px' }}>
            {prs.map((p) => (
              <div key={p.key} className="row between small">
                <span>{p.label}</span>
                <span className="bold">{fmtRecord(p.value, p.unit)} {p.previous !== undefined && <span className="muted">(antes {fmtRecord(p.previous, p.unit)})</span>}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {log.gym && (
        <div className="section stack">
          {log.gym.exercises.map((e) => {
            const ex = getExercise(e.exerciseId);
            return (
              <button key={e.id} className="card tap" onClick={() => ex && nav(`/train/exercise/${ex.id}`)}>
                <div className="row between">
                  <div className="h3">{ex?.name ?? 'Ejercicio eliminado'}</div>
                  {e.supersetGroup && <span className="tag" style={cssVar({ c: 'var(--violet)' })}>Superserie</span>}
                </div>
                <div className="stack mt-8" style={{ ['--gap' as string]: '4px' }}>
                  {e.sets.map((s, i) => (
                    <div key={s.id} className="row small" style={{ opacity: s.type === 'warmup' ? 0.6 : 1 }}>
                      <span className="tiny muted" style={{ width: 70 }}>{s.type === 'warmup' ? 'Calent.' : s.type === 'drop' ? 'Drop' : s.type === 'failure' ? 'Al fallo' : `Serie ${i + 1 - e.sets.slice(0, i).filter((x) => x.type === 'warmup').length}`}</span>
                      <span className="bold kbd-num grow">
                        {s.durationSec ? fmtDuration(s.durationSec) : `${s.weightKg ? `${fmtW(s.weightKg)} × ` : ''}${s.reps ?? 0} reps`}
                      </span>
                      {s.rpe && <span className="tiny muted">RPE {s.rpe}</span>}
                    </div>
                  ))}
                </div>
                {e.notes && <p className="tiny muted mt-8">{e.notes}</p>}
                <div className="tiny muted mt-8">{workingSets(e).length} series efectivas</div>
              </button>
            );
          })}
        </div>
      )}

      {log.run?.intervals && <div className="card mt-16 small">Series: <b>{log.run.intervals.reps} × {log.run.intervals.distanceM} m</b>, descanso {log.run.intervals.restSec}s</div>}
      {log.swim?.sets && log.swim.sets.length > 0 && (
        <div className="card mt-16 stack" style={{ ['--gap' as string]: '4px' }}>
          {log.swim.sets.map((s, i) => <div key={i} className="small">{s.reps} × {s.distanceM} m {SWIM_STROKES.find((x) => x.id === s.stroke)?.name.toLowerCase()} · {s.restSec}s</div>)}
        </div>
      )}
      {log.football && log.football.focus.length > 0 && <div className="row wrap mt-16">{log.football.focus.map((f) => <span key={f} className="tag">{FOOTBALL_FOCUS.find((x) => x.id === f)?.name}</span>)}</div>}
      {log.mobility && <div className="row wrap mt-16">{log.mobility.focus.map((f) => <span key={f} className="tag">{f}</span>)}</div>}
      {log.other && log.other.metrics.length > 0 && (
        <div className="card mt-16 stack" style={{ ['--gap' as string]: '6px' }}>
          {log.other.metrics.map((m, i) => <div key={i} className="row between small"><span className="muted">{m.label}</span><b>{m.value}</b></div>)}
        </div>
      )}
      {log.notes && <div className="card mt-16"><div className="eyebrow">Notas</div><p className="small mt-4">{log.notes}</p></div>}

      <div className="section row">
        {log.gym ? (
          <button className="btn grow" onClick={() => start({ title: log.title, routine: { id: '', name: log.title, sport: log.sport, createdAt: '', exercises: log.gym!.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: workingSets(e).length || 3, reps: getExercise(e.exerciseId)?.rec.reps ?? '8-12', restSec: e.restSec, supersetGroup: e.supersetGroup })) } })}>
            <Repeat size={16} /> Repetir
          </button>
        ) : null}
        <button
          className="btn"
          aria-label="Compartir"
          onClick={async () => {
            const r = await shareCard({ sport: log.sport, eyebrow: `${def.name} · ${formatDate(log.date)}`, title: log.title, stats: [...stats.filter(([l]) => l !== 'RPE').slice(0, prs.length ? 3 : 4), ...(prs.length ? ([['Récords', String(prs.length)]] as [string, string][]) : [])] }, `${log.title} · ATHLETIC OS`);
            if (r === 'downloaded') toast('Imagen descargada');
          }}
        >
          <Share2 size={16} />
        </button>
        <button className="btn grow" onClick={() => (log.gym ? setEdit(true) : nav(`/train/log/${log.sport}?edit=${log.id}`))}><Pencil size={16} /> Editar</button>
        <button className="btn danger" aria-label="Eliminar" onClick={async () => { if (await confirmAction('¿Eliminar entrenamiento?', { detail: 'Se recalcularán récords, XP y estadísticas.', danger: true, ok: 'Eliminar' })) { st.deleteLog(log.id); toast('Entrenamiento eliminado'); nav(-1); } }}>
          <Trash2 size={16} />
        </button>
      </div>
      {edit && <EditMeta log={log} onClose={() => setEdit(false)} />}
    </div>
  );
};

const EditMeta = ({ log, onClose }: { log: WorkoutLog; onClose: () => void }) => {
  const update = useStore((s) => s.updateLog);
  const [m, setM] = useState({ title: log.title, date: log.date, durationMin: log.durationMin, rpe: log.rpe, notes: log.notes ?? '' });
  return (
    <Sheet open onClose={onClose} title="Editar entrenamiento" footer={<button className="btn primary block" onClick={() => { update(log.id, { ...m, notes: m.notes || undefined }); onClose(); toast('Cambios guardados'); }}>Guardar</button>}>
      <div className="stack">
        <Field label="Título"><input className="input" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} /></Field>
        <Field label="Fecha"><input className="input" type="date" value={m.date} onChange={(e) => setM({ ...m, date: e.target.value || m.date })} /></Field>
        <Field label="Duración"><Stepper value={m.durationMin} onChange={(durationMin) => setM({ ...m, durationMin })} step={5} min={1} max={360} unit="min" /></Field>
        <Field label="RPE"><Stepper value={m.rpe} onChange={(rpe) => setM({ ...m, rpe })} min={1} max={10} /></Field>
        <Field label="Notas"><textarea className="textarea" value={m.notes} onChange={(e) => setM({ ...m, notes: e.target.value })} /></Field>
      </div>
    </Sheet>
  );
};
