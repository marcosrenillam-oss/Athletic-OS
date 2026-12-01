import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus, Save, Trash2, Trophy } from 'lucide-react';
import type {
  CyclingBlock,
  FootballBlock,
  FootballFocus,
  MobilityBlock,
  OtherBlock,
  RunBlock,
  SessionPlan,
  SportId,
  SwimBlock,
  WorkoutLog,
} from '@/domain/types';
import { useStore } from '@/store/store';
import { FOOTBALL_FOCUS, RUN_TYPES, sportById, SWIM_STROKES } from '@/data/catalog';
import { checkValidity } from '@/engine/validity';
import { computeRecords, prsForLog } from '@/engine/records';
import { exerciseName } from '@/engine/exerciseLookup';
import { ChipSelect, cssVar, Field, Segmented, Stepper, toast, TopBar } from '@/ui/ui';
import { SportBadge } from '@/components/SportIcon';
import { SportArt } from '@/components/Art';
import { fmtPace, fmtNumber } from '@/utils/format';
import { today } from '@/utils/date';

const DurationInput = ({ sec, onChange }: { sec: number; onChange: (s: number) => void }) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const upd = (nh: number, nm: number, ns: number) => onChange(Math.max(0, nh * 3600 + nm * 60 + ns));
  const box = (v: number, label: string, fn: (n: number) => void, max: number) => (
    <div className="grow">
      <input className="input num" inputMode="numeric" aria-label={label} style={{ textAlign: 'center', fontSize: 22 }} value={v || ''} placeholder="0" onChange={(e) => fn(Math.min(max, Number(e.target.value.replace(/\D/g, '')) || 0))} />
      <div className="tiny muted center mt-4">{label}</div>
    </div>
  );
  return (
    <div className="row">
      {box(h, 'horas', (n) => upd(n, m, s), 23)}
      {box(m, 'min', (n) => upd(h, n, s), 59)}
      {box(s, 'seg', (n) => upd(h, m, n), 59)}
    </div>
  );
};

const MOBILITY_FOCUS = ['Cuerpo completo', 'Cadera', 'Espalda', 'Hombros', 'Tobillos', 'Cuello', 'Isquiotibiales'];

export const SportLogScreen = () => {
  const { sport = 'running' } = useParams<{ sport: SportId }>();
  const [qs] = useSearchParams();
  const loc = useLocation();
  const nav = useNavigate();
  const st = useStore();
  const planned = st.plans.find((p) => p.id === qs.get('plan'));
  const editing = st.logs.find((l) => l.id === qs.get('edit'));
  const guide: SessionPlan | undefined = (loc.state as { plan?: SessionPlan } | null)?.plan ?? planned?.plan;
  const def = sportById(sport as SportId);

  const [base, setBase] = useState(() => ({
    title: editing?.title ?? planned?.title ?? guide?.title ?? def.name,
    date: editing?.date ?? today(),
    time: editing ? editing.startedAt.slice(11, 16) : new Date().toTimeString().slice(0, 5),
    durationMin: editing?.durationMin ?? planned?.minutes ?? guide?.minutes ?? 45,
    rpe: editing?.rpe ?? 6,
    notes: editing?.notes ?? '',
  }));
  const [run, setRun] = useState<RunBlock>(editing?.run ?? { type: 'easy', distanceKm: 5, durationSec: 1800 });
  const [swim, setSwim] = useState<SwimBlock>(editing?.swim ?? { type: 'endurance', stroke: 'freestyle', distanceM: 1000, durationSec: 1500, poolLengthM: 25, sets: [] });
  const [fb, setFb] = useState<FootballBlock>(editing?.football ?? { kind: planned?.isMatch ? 'match' : 'training', minutes: 90, goals: 0, assists: 0, focus: [], scoreFor: 0, scoreAgainst: 0 });
  const [bike, setBike] = useState<CyclingBlock>(editing?.cycling ?? { type: 'road', distanceKm: 30, durationSec: 3600, elevationM: 0 });
  const [mob, setMob] = useState<MobilityBlock>(editing?.mobility ?? { kind: sport === 'recovery' ? 'recovery_walk' : 'mobility', focus: ['Cuerpo completo'] });
  const [other, setOther] = useState<OtherBlock>(editing?.other ?? { activity: '', metrics: [] });

  const usesTime = sport === 'running' || sport === 'swimming' || sport === 'cycling';
  const durationMin = sport === 'running' ? Math.round(run.durationSec / 60) : sport === 'swimming' ? Math.round(swim.durationSec / 60) : sport === 'cycling' ? Math.round(bike.durationSec / 60) : sport === 'football' ? fb.minutes : base.durationMin;

  const log: WorkoutLog = useMemo(
    () => ({
      id: editing?.id ?? 'new',
      sport: sport as SportId,
      title: base.title.trim() || def.name,
      date: base.date,
      startedAt: new Date(`${base.date}T${base.time || '12:00'}:00`).toISOString(),
      durationMin,
      rpe: base.rpe,
      notes: base.notes || undefined,
      plannedId: planned?.id ?? editing?.plannedId,
      ...(sport === 'running' ? { run } : {}),
      ...(sport === 'swimming' ? { swim } : {}),
      ...(sport === 'football' ? { football: fb } : {}),
      ...(sport === 'cycling' ? { cycling: bike } : {}),
      ...(sport === 'mobility' || sport === 'recovery' ? { mobility: mob } : {}),
      ...(sport === 'other' ? { other, title: other.activity || base.title } : {}),
    }),
    [base, run, swim, fb, bike, mob, other, sport, durationMin, planned, editing, def.name],
  );
  const validity = checkValidity(log);

  const save = () => {
    let id: string;
    if (editing) {
      st.updateLog(editing.id, log);
      id = editing.id;
    } else {
      const { id: _drop, ...rest } = log;
      void _drop;
      id = st.addLog(rest);
      if (planned) st.updatePlan(planned.id, { status: 'done', logId: id });
    }
    const prs = prsForLog(computeRecords(useStore.getState().logs), id);
    toast(prs.length ? `¡${prs.length} ${prs.length === 1 ? 'récord nuevo' : 'récords nuevos'}!` : 'Actividad guardada', prs.length ? <Trophy size={16} color="var(--gold)" /> : <Save size={16} />);
    nav(`/train/history/${id}`, { replace: true });
  };

  return (
    <div className="screen no-tabbar">
      <TopBar back title={editing ? 'Editar actividad' : `Registrar ${def.name.toLowerCase()}`} right={<SportBadge sport={sport as SportId} />} />
      <div style={{ marginBottom: 16 }}>
        <SportArt sport={sport as SportId} height={130}>
          <div className="display" style={{ fontSize: 24, color: '#fff' }}>{def.name}</div>
          <div className="tiny" style={{ color: 'rgba(255,255,255,.78)' }}>{def.description}</div>
        </SportArt>
      </div>

      {guide && (guide.blocks?.length || guide.exercises.length > 0) && (
        <div className="card accent" style={{ ...cssVar({ c: def.color }), marginBottom: 16 }}>
          <div className="eyebrow">Sesión planificada</div>
          <div className="h3 mt-4">{guide.title}</div>
          <div className="stack mt-8" style={{ ['--gap' as string]: '6px' }}>
            {guide.blocks?.map((b, i) => (
              <div key={i} className="small">
                <b>{b.label}:</b> <span className="text-2">{b.detail}</span>
              </div>
            ))}
            {guide.exercises.map((e, i) => (
              <div key={i} className="small text-2">
                • {exerciseName(e.exerciseId)} — {e.sets} × {e.reps}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="stack" style={{ ['--gap' as string]: '16px' }}>
        {sport === 'running' && (
          <>
            <Field label="Tipo">
              <ChipSelect value={run.type} onChange={(v) => setRun({ ...run, type: v as RunBlock['type'] })} options={RUN_TYPES.map((r) => ({ id: r.id, label: r.name }))} />
            </Field>
            <Field label="Distancia">
              <Stepper value={run.distanceKm} onChange={(distanceKm) => setRun({ ...run, distanceKm })} step={0.5} decimals={2} unit="km" />
            </Field>
            <Field label="Tiempo">
              <DurationInput sec={run.durationSec} onChange={(durationSec) => setRun({ ...run, durationSec })} />
            </Field>
            <LiveStats items={[['Ritmo', fmtPace(run.durationSec / Math.max(run.distanceKm, 0.01))], ['Velocidad', `${fmtNumber(run.distanceKm / Math.max(run.durationSec / 3600, 0.001), 1)} km/h`]]} />
            {run.type === 'intervals' && (
              <div className="grid-3">
                <Field label="Repeticiones">
                  <input className="input" inputMode="numeric" value={run.intervals?.reps ?? ''} onChange={(e) => setRun({ ...run, intervals: { reps: Number(e.target.value) || 0, distanceM: run.intervals?.distanceM ?? 400, restSec: run.intervals?.restSec ?? 90 } })} />
                </Field>
                <Field label="Metros">
                  <input className="input" inputMode="numeric" value={run.intervals?.distanceM ?? ''} onChange={(e) => setRun({ ...run, intervals: { reps: run.intervals?.reps ?? 6, distanceM: Number(e.target.value) || 0, restSec: run.intervals?.restSec ?? 90 } })} />
                </Field>
                <Field label="Descanso (s)">
                  <input className="input" inputMode="numeric" value={run.intervals?.restSec ?? ''} onChange={(e) => setRun({ ...run, intervals: { reps: run.intervals?.reps ?? 6, distanceM: run.intervals?.distanceM ?? 400, restSec: Number(e.target.value) || 0 } })} />
                </Field>
              </div>
            )}
            <div className="grid-2">
              <Field label="Desnivel (m)">
                <input className="input" inputMode="numeric" value={run.elevationM ?? ''} onChange={(e) => setRun({ ...run, elevationM: Number(e.target.value) || undefined })} />
              </Field>
              <Field label="FC media (ppm)">
                <input className="input" inputMode="numeric" value={run.avgHr ?? ''} onChange={(e) => setRun({ ...run, avgHr: Number(e.target.value) || undefined })} />
              </Field>
            </div>
          </>
        )}

        {sport === 'swimming' && (
          <>
            <Field label="Tipo de sesión">
              <ChipSelect value={swim.type} onChange={(v) => setSwim({ ...swim, type: v as SwimBlock['type'] })} options={[{ id: 'technique', label: 'Técnica' }, { id: 'endurance', label: 'Resistencia' }, { id: 'speed', label: 'Velocidad' }, { id: 'mixed', label: 'Mixta' }]} />
            </Field>
            <Field label="Estilo principal">
              <ChipSelect value={swim.stroke} onChange={(v) => setSwim({ ...swim, stroke: v as SwimBlock['stroke'] })} options={SWIM_STROKES.map((s) => ({ id: s.id, label: s.name }))} />
            </Field>
            <Field label="Piscina">
              <Segmented value={String(swim.poolLengthM)} onChange={(v) => setSwim({ ...swim, poolLengthM: Number(v) as SwimBlock['poolLengthM'] })} options={[{ id: '25', label: '25 m' }, { id: '50', label: '50 m' }, { id: '0', label: 'Aguas abiertas' }]} />
            </Field>
            <Field label="Distancia total">
              <Stepper value={swim.distanceM} onChange={(distanceM) => setSwim({ ...swim, distanceM })} step={swim.poolLengthM || 50} unit="m" />
            </Field>
            <Field label="Tiempo">
              <DurationInput sec={swim.durationSec} onChange={(durationSec) => setSwim({ ...swim, durationSec })} />
            </Field>
            <LiveStats items={[['Ritmo', fmtPace(swim.durationSec / Math.max(swim.distanceM / 100, 0.01), '/100m')], ['Largos', swim.poolLengthM ? String(Math.round(swim.distanceM / swim.poolLengthM)) : '—']]} />
            <div>
              <div className="row between">
                <span className="label">Series (opcional)</span>
                <button className="btn sm ghost" onClick={() => setSwim({ ...swim, sets: [...(swim.sets ?? []), { reps: 4, distanceM: 100, restSec: 20, stroke: swim.stroke }] })}>
                  <Plus size={14} /> Serie
                </button>
              </div>
              {(swim.sets ?? []).map((s, i) => (
                <div key={i} className="row mt-8">
                  <input className="input" style={{ width: 60 }} inputMode="numeric" aria-label="Repeticiones" value={s.reps} onChange={(e) => setSwim({ ...swim, sets: swim.sets!.map((x, j) => (j === i ? { ...x, reps: Number(e.target.value) || 0 } : x)) })} />
                  <span className="muted">×</span>
                  <input className="input" style={{ width: 76 }} inputMode="numeric" aria-label="Metros" value={s.distanceM} onChange={(e) => setSwim({ ...swim, sets: swim.sets!.map((x, j) => (j === i ? { ...x, distanceM: Number(e.target.value) || 0 } : x)) })} />
                  <span className="small muted">m</span>
                  <select className="select grow" aria-label="Estilo" value={s.stroke} onChange={(e) => setSwim({ ...swim, sets: swim.sets!.map((x, j) => (j === i ? { ...x, stroke: e.target.value as SwimBlock['stroke'] } : x)) })}>
                    {SWIM_STROKES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                  <button className="icon-btn sm" aria-label="Quitar serie" onClick={() => setSwim({ ...swim, sets: swim.sets!.filter((_, j) => j !== i) })}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {sport === 'football' && (
          <>
            <Segmented value={fb.kind} onChange={(kind) => setFb({ ...fb, kind })} options={[{ id: 'match', label: 'Partido' }, { id: 'training', label: 'Entrenamiento' }]} />
            <Field label="Minutos jugados">
              <Stepper value={fb.minutes} onChange={(minutes) => setFb({ ...fb, minutes })} step={5} max={150} unit="min" />
            </Field>
            {fb.kind === 'match' && (
              <>
                <div className="grid-2">
                  <Field label="Goles"><Stepper value={fb.goals} onChange={(goals) => setFb({ ...fb, goals })} max={20} /></Field>
                  <Field label="Asistencias"><Stepper value={fb.assists} onChange={(assists) => setFb({ ...fb, assists })} max={20} /></Field>
                </div>
                <div className="grid-2">
                  <Field label="Tu equipo"><Stepper value={fb.scoreFor} onChange={(scoreFor) => setFb({ ...fb, scoreFor, result: scoreFor > (fb.scoreAgainst ?? 0) ? 'win' : scoreFor === fb.scoreAgainst ? 'draw' : 'loss' })} max={30} /></Field>
                  <Field label="Rival"><Stepper value={fb.scoreAgainst} onChange={(scoreAgainst) => setFb({ ...fb, scoreAgainst, result: (fb.scoreFor ?? 0) > scoreAgainst ? 'win' : fb.scoreFor === scoreAgainst ? 'draw' : 'loss' })} max={30} /></Field>
                </div>
                <Field label="Posición">
                  <input className="input" value={fb.position ?? ''} onChange={(e) => setFb({ ...fb, position: e.target.value })} placeholder="Ej.: Lateral derecho" />
                </Field>
              </>
            )}
            <Field label="Trabajo realizado">
              <ChipSelect multi value={fb.focus} onChange={(v) => setFb({ ...fb, focus: v as FootballFocus[] })} options={FOOTBALL_FOCUS.map((f) => ({ id: f.id, label: f.name }))} />
            </Field>
          </>
        )}

        {sport === 'cycling' && (
          <>
            <Field label="Tipo">
              <ChipSelect value={bike.type} onChange={(v) => setBike({ ...bike, type: v as CyclingBlock['type'] })} options={[{ id: 'road', label: 'Carretera' }, { id: 'mtb', label: 'Montaña' }, { id: 'indoor', label: 'Rodillo' }, { id: 'commute', label: 'Desplazamiento' }]} />
            </Field>
            <Field label="Distancia"><Stepper value={bike.distanceKm} onChange={(distanceKm) => setBike({ ...bike, distanceKm })} step={1} decimals={1} unit="km" /></Field>
            <Field label="Tiempo"><DurationInput sec={bike.durationSec} onChange={(durationSec) => setBike({ ...bike, durationSec })} /></Field>
            <Field label="Desnivel positivo"><Stepper value={bike.elevationM} onChange={(elevationM) => setBike({ ...bike, elevationM })} step={50} unit="m" /></Field>
            <LiveStats items={[['Velocidad media', `${fmtNumber(bike.distanceKm / Math.max(bike.durationSec / 3600, 0.001), 1)} km/h`]]} />
          </>
        )}

        {(sport === 'mobility' || sport === 'recovery') && (
          <>
            <Field label="Tipo">
              <ChipSelect value={mob.kind} onChange={(v) => setMob({ ...mob, kind: v as MobilityBlock['kind'] })} options={[{ id: 'mobility', label: 'Movilidad' }, { id: 'stretching', label: 'Estiramientos' }, { id: 'yoga', label: 'Yoga' }, { id: 'foam_roll', label: 'Foam roller' }, { id: 'recovery_walk', label: 'Paseo suave' }]} />
            </Field>
            <Field label="Zonas">
              <ChipSelect multi value={mob.focus} onChange={(v) => setMob({ ...mob, focus: v as string[] })} options={MOBILITY_FOCUS.map((f) => ({ id: f, label: f }))} />
            </Field>
          </>
        )}

        {sport === 'other' && (
          <>
            <Field label="Actividad">
              <input className="input" value={other.activity} onChange={(e) => setOther({ ...other, activity: e.target.value })} placeholder="Pádel, tenis, escalada, baloncesto…" />
            </Field>
            <div>
              <div className="row between">
                <span className="label">Métricas propias</span>
                <button className="btn sm ghost" onClick={() => setOther({ ...other, metrics: [...other.metrics, { label: '', value: '' }] })}>
                  <Plus size={14} /> Métrica
                </button>
              </div>
              {other.metrics.map((m, i) => (
                <div key={i} className="row mt-8">
                  <input className="input" placeholder="Nombre (p. ej. Sets ganados)" value={m.label} onChange={(e) => setOther({ ...other, metrics: other.metrics.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                  <input className="input" style={{ width: 110 }} placeholder="Valor" value={m.value} onChange={(e) => setOther({ ...other, metrics: other.metrics.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                  <button className="icon-btn sm" aria-label="Quitar métrica" onClick={() => setOther({ ...other, metrics: other.metrics.filter((_, j) => j !== i) })}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {!usesTime && sport !== 'football' && (
          <Field label="Duración">
            <Stepper value={base.durationMin} onChange={(durationMin) => setBase({ ...base, durationMin })} step={5} min={1} max={360} unit="min" />
          </Field>
        )}

        <div className="divider" />
        <Field label="Título">
          <input className="input" value={base.title} onChange={(e) => setBase({ ...base, title: e.target.value })} />
        </Field>
        <div className="grid-2">
          <Field label="Fecha">
            <input className="input" type="date" value={base.date} max={today()} onChange={(e) => setBase({ ...base, date: e.target.value || today() })} />
          </Field>
          <Field label="Hora">
            <input className="input" type="time" value={base.time} onChange={(e) => setBase({ ...base, time: e.target.value })} />
          </Field>
        </div>
        <Field label="Esfuerzo percibido (RPE)">
          <div className="chips">
            {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
              <button key={r} className={`chip ${base.rpe === r ? 'on' : ''}`} style={{ minWidth: 38, justifyContent: 'center' }} onClick={() => setBase({ ...base, rpe: r })}>
                {r}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Notas">
          <textarea className="textarea" value={base.notes} onChange={(e) => setBase({ ...base, notes: e.target.value })} placeholder="Sensaciones, clima, material…" />
        </Field>
        {!validity.valid && <p className="small" style={{ color: 'var(--gold)' }}>Se guardará pero no sumará XP: {validity.reason?.toLowerCase()}.</p>}
      </div>

      <div className="action-bar">
        <button className="btn primary lg block" onClick={save}>
          <Save size={18} /> {editing ? 'Guardar cambios' : 'Guardar actividad'}
        </button>
      </div>
    </div>
  );
};

const LiveStats = ({ items }: { items: [string, string][] }) => (
  <div className={items.length > 1 ? 'grid-2' : ''}>
    {items.map(([l, v]) => (
      <div key={l} className="card tight">
        <div className="tiny muted">{l}</div>
        <div className="num mt-4" style={{ fontSize: 24 }}>
          {v}
        </div>
      </div>
    ))}
  </div>
);
