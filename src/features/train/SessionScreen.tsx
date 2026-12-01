import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  ChevronLeft,
  Info,
  Link2,
  MoreHorizontal,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { ExerciseEntry, SetEntry, SetType } from '@/domain/types';
import { useStore } from '@/store/store';
import { getExercise } from '@/engine/exerciseLookup';
import { suggestNext } from '@/engine/progression';
import { checkValidity } from '@/engine/validity';
import { computeRecords, prsForLog } from '@/engine/records';
import { ExercisePicker, musclesOf } from '@/components/ExercisePicker';
import { confirmAction, cssVar, Field, NumInput, Sheet, Stepper, toast } from '@/ui/ui';
import { fmtVolume, fromUserWeight, toUserWeight, weightUnit } from '@/utils/format';
import { RestBar } from './restTimer';
import { useElapsed } from './useElapsed';
import { sportById } from '@/data/catalog';

const SET_TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure'];
const SET_LABEL: Record<SetType, string> = { normal: '', warmup: 'C', drop: 'D', failure: 'F' };
const RPES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

const num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'));
  return isNaN(n) ? undefined : n;
};

export const SessionScreen = () => {
  const active = useStore((s) => s.active);
  const logs = useStore((s) => s.logs);
  const st = useStore();
  const nav = useNavigate();
  const elapsed = useElapsed(active?.startedAt);
  const [picker, setPicker] = useState<{ replace?: string } | null>(null);
  const [menu, setMenu] = useState<ExerciseEntry | null>(null);
  const [rest, setRest] = useState<{ endAt: number; total: number } | null>(null);
  const [finish, setFinish] = useState(false);

  if (!active) return <Navigate to="/train" replace />;

  const doneSets = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done && s.type !== 'warmup').length, 0);
  const volume = active.exercises.reduce((v, e) => v + e.sets.filter((s) => s.done && s.type !== 'warmup').reduce((a, s) => a + (s.weightKg ?? 0) * (s.reps ?? 0), 0), 0);

  const onToggle = (e: ExerciseEntry, s: SetEntry, idx: number) => {
    const done = !s.done;
    st.updateSet(e.id, s.id, { done });
    if (!done) return;
    // En superserie, el descanso llega tras el último ejercicio del grupo
    const i = active.exercises.findIndex((x) => x.id === e.id);
    const next = active.exercises[i + 1];
    const inGroupNotLast = e.supersetGroup && next?.supersetGroup === e.supersetGroup;
    const lastSetOfExercise = idx === e.sets.length - 1;
    if (inGroupNotLast) return;
    const restSec = s.type === 'warmup' ? Math.min(60, e.restSec) : e.restSec;
    if (!lastSetOfExercise || next) setRest({ endAt: Date.now() + restSec * 1000, total: restSec });
  };

  return (
    <div className="screen no-tabbar">
      <header className="topbar">
        <button className="icon-btn" aria-label="Volver" onClick={() => nav(-1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="title">
          <div className="eyebrow" style={{ color: sportById(active.sport).color }}>
            {sportById(active.sport).name} · en curso
          </div>
          <div className="h3 ellipsis">{active.title}</div>
        </div>
        <button className="btn primary sm" onClick={() => setFinish(true)}>
          <Check size={16} /> Terminar
        </button>
      </header>

      <div className="grid-3">
        <Metric label="Tiempo" value={elapsed} />
        <Metric label="Series" value={String(doneSets)} />
        <Metric label="Volumen" value={fmtVolume(volume)} />
      </div>

      <div className="stack mt-16" style={{ ['--gap' as string]: '12px' }}>
        {active.exercises.map((e, i) => (
          <ExerciseCard
            key={e.id}
            entry={e}
            prev={active.exercises[i - 1]}
            next={active.exercises[i + 1]}
            logs={logs}
            onMenu={() => setMenu(e)}
            onToggle={(s, idx) => onToggle(e, s, idx)}
          />
        ))}
        {active.exercises.length === 0 && (
          <div className="card center">
            <p className="text-2">Añade tu primer ejercicio para empezar a registrar series.</p>
          </div>
        )}
        <button className="btn block outline" onClick={() => setPicker({})}>
          <Plus size={18} /> Añadir ejercicio
        </button>
        <button
          className="btn ghost block"
          style={{ color: 'var(--red)' }}
          onClick={async () => {
            if (await confirmAction('¿Descartar la sesión?', { detail: 'No se guardará nada de esta sesión.', danger: true, ok: 'Descartar' })) {
              st.cancelSession();
              nav('/train', { replace: true });
            }
          }}
        >
          Descartar sesión
        </button>
      </div>

      {rest && <RestBar endAt={rest.endAt} total={rest.total} onChange={(endAt, total) => setRest({ endAt, total })} onDone={() => setRest(null)} />}

      <ExercisePicker
        open={!!picker}
        replacing={picker?.replace ? active.exercises.find((x) => x.id === picker.replace)?.exerciseId : undefined}
        title={picker?.replace ? 'Sustituir ejercicio' : 'Añadir ejercicio'}
        onClose={() => setPicker(null)}
        onPick={(id) => (picker?.replace ? st.replaceExercise(picker.replace, id) : st.addExercise(id))}
      />
      <EntryMenu entry={menu} onClose={() => setMenu(null)} onReplace={(id) => setPicker({ replace: id })} />
      <FinishSheet open={finish} onClose={() => setFinish(false)} />
    </div>
  );
};

const Metric = ({ label, value }: { label: string; value: string }) => (
  <div className="card tight center">
    <div className="num" style={{ fontSize: 22 }}>
      {value}
    </div>
    <div className="tiny muted mt-4">{label}</div>
  </div>
);

const ExerciseCard = ({
  entry,
  prev,
  next,
  logs,
  onMenu,
  onToggle,
}: {
  entry: ExerciseEntry;
  prev?: ExerciseEntry;
  next?: ExerciseEntry;
  logs: ReturnType<typeof useStore.getState>['logs'];
  onMenu: () => void;
  onToggle: (s: SetEntry, idx: number) => void;
}) => {
  const st = useStore();
  const nav = useNavigate();
  const ex = getExercise(entry.exerciseId);
  const sug = useMemo(() => suggestNext(logs, entry.exerciseId, ex?.rec.reps), [logs, entry.exerciseId, ex]);
  if (!ex) return null;
  const weighted = ex.metric === 'weight_reps';
  const timed = ex.metric === 'time';
  const inSuperset = !!entry.supersetGroup && (prev?.supersetGroup === entry.supersetGroup || next?.supersetGroup === entry.supersetGroup);
  let n = 0;
  return (
    <div className={`card ${inSuperset ? 'superset-rail' : ''}`} style={inSuperset ? { borderLeftColor: 'var(--violet)' } : undefined}>
      {inSuperset && prev?.supersetGroup !== entry.supersetGroup && (
        <div className="tag" style={{ ...cssVar({ c: 'var(--violet)' }), marginBottom: 8 }}>
          <Link2 size={12} /> Superserie
        </div>
      )}
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <button className="grow" style={{ textAlign: 'left' }} onClick={() => nav(`/train/exercise/${ex.id}`)}>
          <div className="h3">{ex.name}</div>
          <div className="tiny muted">
            {musclesOf(ex.primary)} · {ex.rec.reps} · descanso {entry.restSec}s
          </div>
        </button>
        <button className="icon-btn sm plain" aria-label="Opciones del ejercicio" onClick={onMenu}>
          <MoreHorizontal size={18} />
        </button>
      </div>
      {sug.kind !== 'first' && (
        <div className="row small mt-8" style={{ ['--gap' as string]: '6px', color: sug.kind === 'increase' ? 'var(--green)' : sug.kind === 'deload' ? 'var(--orange)' : 'var(--blue-2)' }}>
          <TrendingUp size={14} />
          <span>{sug.message}</span>
        </div>
      )}
      <div className={`set-grid set-head mt-16 ${weighted ? '' : 'no-weight'}`}>
        <span className="center">Serie</span>
        {weighted && <span className="center">{weightUnit()}</span>}
        <span className="center">{timed ? 'seg' : 'reps'}</span>
        <span className="center">RPE</span>
        <span />
      </div>
      {entry.sets.map((s, idx) => {
        if (s.type !== 'warmup') n += 1;
        return (
          <div key={s.id} className={`set-grid set-row ${weighted ? '' : 'no-weight'} ${s.done ? 'done' : ''}`}>
            <button
              className={`set-num ${s.type}`}
              aria-label={`Tipo de serie: ${s.type}. Toca para cambiar`}
              onClick={() => st.updateSet(entry.id, s.id, { type: SET_TYPES[(SET_TYPES.indexOf(s.type) + 1) % SET_TYPES.length] })}
              onContextMenu={(ev) => {
                ev.preventDefault();
                st.removeSet(entry.id, s.id);
              }}
            >
              {SET_LABEL[s.type] || n}
            </button>
            {weighted && (
              <NumInput label={`Peso en ${weightUnit()}`} value={s.weightKg === undefined ? undefined : toUserWeight(s.weightKg)} onChange={(v) => st.updateSet(entry.id, s.id, { weightKg: v === undefined ? undefined : fromUserWeight(v) })} />
            )}
            {timed ? (
              <NumInput label="Segundos" decimal={false} value={s.durationSec} onChange={(v) => st.updateSet(entry.id, s.id, { durationSec: v })} />
            ) : (
              <NumInput label="Repeticiones" decimal={false} value={s.reps} onChange={(v) => st.updateSet(entry.id, s.id, { reps: v === undefined ? undefined : Math.round(v) })} />
            )}
            <select className="set-input" aria-label="RPE" style={{ fontSize: 16, appearance: 'none', padding: 0, textAlignLast: 'center' }} value={s.rpe ?? ''} onChange={(ev) => st.updateSet(entry.id, s.id, { rpe: num(ev.target.value) })}>
              <option value="">–</option>
              {RPES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button className={`check ${s.done ? 'on' : ''}`} aria-label={s.done ? 'Marcar como no hecha' : 'Marcar serie hecha'} onClick={() => onToggle(s, idx)}>
              <Check size={18} strokeWidth={3} />
            </button>
          </div>
        );
      })}
      <div className="row mt-8">
        <button className="btn sm grow" onClick={() => st.addSet(entry.id)}>
          <Plus size={15} /> Serie
        </button>
        <button className="btn sm" onClick={() => st.addSet(entry.id, 'warmup')}>
          <Plus size={15} /> Calentamiento
        </button>
        {entry.sets.length > 0 && (
          <button className="btn sm" aria-label="Quitar última serie" onClick={() => st.removeSet(entry.id, entry.sets[entry.sets.length - 1].id)}>
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </div>
  );
};

const EntryMenu = ({ entry, onClose, onReplace }: { entry: ExerciseEntry | null; onClose: () => void; onReplace: (id: string) => void }) => {
  const st = useStore();
  const nav = useNavigate();
  if (!entry) return null;
  const ex = getExercise(entry.exerciseId);
  const act = (fn: () => void) => () => {
    fn();
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={ex?.name}>
      <div className="list">
        <button className="list-row" onClick={act(() => onReplace(entry.id))}>
          <ArrowLeftRight size={18} /> <span className="grow">Sustituir ejercicio</span>
        </button>
        <button className="list-row" onClick={act(() => st.toggleSuperset(entry.id))}>
          <Link2 size={18} /> <span className="grow">Unir / separar superserie con el siguiente</span>
        </button>
        <button className="list-row" onClick={act(() => st.moveExercise(entry.id, -1))}>
          <ArrowUp size={18} /> <span className="grow">Subir</span>
        </button>
        <button className="list-row" onClick={act(() => st.moveExercise(entry.id, 1))}>
          <ArrowDown size={18} /> <span className="grow">Bajar</span>
        </button>
        <button className="list-row" onClick={act(() => nav(`/train/exercise/${entry.exerciseId}`))}>
          <Info size={18} /> <span className="grow">Ver técnica e historial</span>
        </button>
        <button className="list-row" style={{ color: 'var(--red)' }} onClick={act(() => st.removeExercise(entry.id))}>
          <Trash2 size={18} /> <span className="grow">Quitar de la sesión</span>
        </button>
      </div>
      <div className="mt-16">
        <Field label="Descanso entre series">
          <Stepper value={entry.restSec} onChange={(restSec) => st.updateEntry(entry.id, { restSec })} step={15} min={0} max={600} unit="s" />
        </Field>
      </div>
      <div className="mt-16">
        <Field label="Notas del ejercicio">
          <input className="input" value={entry.notes ?? ''} onChange={(e) => st.updateEntry(entry.id, { notes: e.target.value })} placeholder="Agarre, ajustes de máquina…" />
        </Field>
      </div>
    </Sheet>
  );
};

const FinishSheet = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const st = useStore();
  const active = st.active;
  const nav = useNavigate();
  const minutes = active ? Math.max(1, Math.round((Date.now() - new Date(active.startedAt).getTime()) / 60000)) : 0;
  const [title, setTitle] = useState(active?.title ?? '');
  const [dur, setDur] = useState<number | undefined>(undefined);
  const [rpe, setRpe] = useState<number | undefined>(7);
  const [notes, setNotes] = useState('');
  const [saveRoutine, setSaveRoutine] = useState(false);
  if (!open || !active) return null;

  const preview = {
    id: 'preview', sport: active.sport, title, date: '', startedAt: active.startedAt, durationMin: dur ?? minutes, rpe,
    gym: { exercises: active.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })) },
  };
  const validity = checkValidity(preview);

  const save = () => {
    if (saveRoutine)
      st.saveRoutine({
        name: title || active.title,
        sport: active.sport,
        source: 'user',
        exercises: active.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          sets: e.sets.filter((s) => s.type !== 'warmup').length || 3,
          reps: getExercise(e.exerciseId)?.rec.reps ?? '8-12',
          restSec: e.restSec,
          supersetGroup: e.supersetGroup,
        })),
      });
    const id = st.finishSession({ title, durationMin: dur ?? minutes, rpe, notes: notes || undefined });
    if (!id) return;
    const logs = useStore.getState().logs;
    const prs = prsForLog(computeRecords(logs), id);
    toast(prs.length ? `¡${prs.length} ${prs.length === 1 ? 'récord nuevo' : 'récords nuevos'}!` : 'Entrenamiento guardado', prs.length ? <Trophy size={16} color="var(--gold)" /> : <Save size={16} />);
    nav(`/train/history/${id}`, { replace: true });
  };

  return (
    <Sheet open onClose={onClose} title="Terminar entrenamiento" footer={<button className="btn primary lg block" onClick={save}>Guardar entrenamiento</button>}>
      <div className="stack">
        {!validity.valid && (
          <div className="demo-banner" style={{ marginBottom: 0 }}>
            <Info size={16} color="var(--gold)" />
            <span>
              Se guardará, pero no sumará XP ni racha: {validity.reason?.toLowerCase()}.
            </span>
          </div>
        )}
        <Field label="Título">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Duración (min)">
          <Stepper value={dur ?? minutes} onChange={setDur} step={5} min={1} max={360} unit="min" />
        </Field>
        <Field label="Esfuerzo global (RPE 1–10)" hint="1 = muy suave · 10 = máximo esfuerzo">
          <div className="chips">
            {[3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
              <button key={r} className={`chip ${rpe === r ? 'on' : ''}`} onClick={() => setRpe(r)} style={{ minWidth: 40, justifyContent: 'center' }}>
                {r}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Notas">
          <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="¿Cómo te has sentido?" />
        </Field>
        {!active.routineId && active.exercises.length > 0 && (
          <label className="row card tight">
            <input type="checkbox" checked={saveRoutine} onChange={(e) => setSaveRoutine(e.target.checked)} style={{ width: 20, height: 20 }} />
            <span className="small">Guardar también como rutina reutilizable</span>
          </label>
        )}
      </div>
    </Sheet>
  );
};
