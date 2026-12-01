import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, CalendarPlus, Link2, ListChecks, Play, Plus, Trash2 } from 'lucide-react';
import type { Routine, SportId, TemplateExercise } from '@/domain/types';
import { useStore } from '@/store/store';
import { exerciseName, getExercise } from '@/engine/exerciseLookup';
import { estimateMinutes } from '@/engine/generator';
import { ExercisePicker } from '@/components/ExercisePicker';
import { confirmAction, cssVar, Empty, Field, Segmented, Sheet, toast, TopBar } from '@/ui/ui';
import { today } from '@/utils/date';
import { useStartTemplate } from './useStartPlan';

export const RoutinesScreen = () => {
  const routines = useStore((s) => s.routines);
  const nav = useNavigate();
  const start = useStartTemplate();
  return (
    <div className="screen">
      <TopBar back title="Rutinas" right={<button className="icon-btn" aria-label="Nueva rutina" onClick={() => nav('/train/routines/new')}><Plus size={20} /></button>} />
      {routines.length === 0 ? (
        <Empty icon={<ListChecks size={22} />} title="Sin rutinas" text="Crea plantillas reutilizables o guárdalas desde el Smart Coach." action={<button className="btn primary" onClick={() => nav('/train/routines/new')}>Crear rutina</button>} />
      ) : (
        <div className="stack">
          {routines.map((r) => (
            <div key={r.id} className="card">
              <button style={{ textAlign: 'left', width: '100%' }} onClick={() => nav(`/train/routines/${r.id}`)}>
                <div className="row between">
                  <div className="h3">{r.name}</div>
                  {r.source === 'coach' && <span className="tag" style={cssVar({ c: 'var(--violet)' })}>Coach</span>}
                </div>
                <div className="small muted mt-4 ellipsis">{r.exercises.map((e) => exerciseName(e.exerciseId)).join(' · ')}</div>
                <div className="tiny muted mt-4">{r.exercises.length} ejercicios · ~{estimateMinutes(r.exercises) + 8} min</div>
              </button>
              <button className="btn sm primary mt-16" onClick={() => start({ routine: r })}><Play size={14} /> Empezar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const RoutineEditor = () => {
  const { id } = useParams();
  const st = useStore();
  const existing = st.routines.find((r) => r.id === id);
  const [r, setR] = useState<Omit<Routine, 'id' | 'createdAt'> & { id?: string }>(existing ?? { name: '', sport: 'gym', exercises: [], source: 'user' });
  const [picker, setPicker] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [date, setDate] = useState(today());
  const nav = useNavigate();
  const start = useStartTemplate();
  const upd = (i: number, p: Partial<TemplateExercise>) => setR({ ...r, exercises: r.exercises.map((e, j) => (j === i ? { ...e, ...p } : e)) });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= r.exercises.length) return;
    const ex = [...r.exercises];
    [ex[i], ex[j]] = [ex[j], ex[i]];
    setR({ ...r, exercises: ex });
  };
  const save = () => {
    const rid = st.saveRoutine({ ...r, name: r.name.trim() || 'Mi rutina' });
    toast('Rutina guardada');
    return rid;
  };
  return (
    <div className="screen no-tabbar">
      <TopBar back title={existing ? 'Editar rutina' : 'Nueva rutina'} right={existing && (
        <button className="icon-btn" aria-label="Eliminar rutina" onClick={async () => { if (await confirmAction('¿Eliminar rutina?', { danger: true, ok: 'Eliminar' })) { st.deleteRoutine(existing.id); nav('/train/routines', { replace: true }); } }}>
          <Trash2 size={18} />
        </button>
      )} />
      <div className="stack">
        <Field label="Nombre"><input className="input" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="Ej.: Torso A" /></Field>
        <Segmented value={r.sport} onChange={(sport) => setR({ ...r, sport: sport as SportId })} options={[{ id: 'gym', label: 'Gimnasio' }, { id: 'home', label: 'Casa' }, { id: 'calisthenics', label: 'Calistenia' }]} />
        {r.exercises.map((e, i) => {
          const ex = getExercise(e.exerciseId);
          const linked = e.supersetGroup && r.exercises[i + 1]?.supersetGroup === e.supersetGroup;
          return (
            <div key={i} className={`card tight ${e.supersetGroup ? 'superset-rail' : ''}`}>
              <div className="row">
                <div className="grow bold small">{ex?.name ?? 'Ejercicio eliminado'}</div>
                <button className="icon-btn sm plain" aria-label="Subir" onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
                <button className="icon-btn sm plain" aria-label="Bajar" onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
                <button className="icon-btn sm plain" aria-label="Quitar" onClick={() => setR({ ...r, exercises: r.exercises.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
              </div>
              <div className="grid-3 mt-8">
                <Field label="Series"><input className="input" inputMode="numeric" value={e.sets} onChange={(x) => upd(i, { sets: Number(x.target.value) || 1 })} /></Field>
                <Field label="Reps"><input className="input" value={e.reps} onChange={(x) => upd(i, { reps: x.target.value })} /></Field>
                <Field label="Desc. (s)"><input className="input" inputMode="numeric" value={e.restSec} onChange={(x) => upd(i, { restSec: Number(x.target.value) || 0 })} /></Field>
              </div>
              {i < r.exercises.length - 1 && (
                <button className="btn ghost sm mt-8" style={{ color: linked ? 'var(--violet)' : undefined }} onClick={() => {
                  const g = linked ? undefined : e.supersetGroup ?? `S${i}`;
                  setR({ ...r, exercises: r.exercises.map((x, j) => (j === i || j === i + 1 ? { ...x, supersetGroup: g } : x)) });
                }}>
                  <Link2 size={14} /> {linked ? 'En superserie con el siguiente' : 'Superserie con el siguiente'}
                </button>
              )}
            </div>
          );
        })}
        <button className="btn outline block" onClick={() => setPicker(true)}><Plus size={17} /> Añadir ejercicio</button>
        {r.exercises.length > 0 && <p className="tiny muted center">Duración estimada ~{estimateMinutes(r.exercises) + 8} min (incluye calentamiento)</p>}
      </div>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={(eid) => { const ex = getExercise(eid); setR({ ...r, exercises: [...r.exercises, { exerciseId: eid, sets: ex?.rec.sets ?? 3, reps: ex?.rec.reps ?? '8-12', restSec: ex?.rec.restSec ?? 90 }] }); }} />
      <Sheet open={schedule} onClose={() => setSchedule(false)} title="Programar rutina" footer={<button className="btn primary block" onClick={() => {
        const rid = save();
        st.addPlan({ date, sport: r.sport, title: r.name || 'Mi rutina', minutes: estimateMinutes(r.exercises) + 8, routineId: rid });
        setSchedule(false);
        toast('Añadida al calendario');
      }}>Añadir al calendario</button>}>
        <Field label="Fecha"><input className="input" type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} /></Field>
      </Sheet>
      <div className="action-bar">
        <button className="btn" aria-label="Programar" disabled={!r.exercises.length} onClick={() => setSchedule(true)}><CalendarPlus size={18} /></button>
        <button className="btn" disabled={!r.exercises.length} onClick={() => { const rid = save(); void start({ routine: { ...r, id: rid, name: r.name || 'Mi rutina', createdAt: '' } as Routine }); }}><Play size={16} /> Empezar</button>
        <button className="btn primary grow" disabled={!r.exercises.length} onClick={() => { save(); nav('/train/routines', { replace: true }); }}>Guardar</button>
      </div>
    </div>
  );
};
