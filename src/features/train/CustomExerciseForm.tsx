import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import type { EquipmentId, Exercise, GoalId, MetricType, MovementPattern, MuscleId, SportId } from '@/domain/types';
import { useStore } from '@/store/store';
import { EQUIPMENT, GOALS, MUSCLES, PATTERN_NAMES, SPORTS } from '@/data/catalog';
import { getExercise } from '@/engine/exerciseLookup';
import { ChipSelect, confirmAction, Field, Segmented, Stepper, toast, TopBar } from '@/ui/ui';
import { uid } from '@/utils/id';

const blank = (): Exercise => ({
  id: uid('custom'),
  name: '',
  description: '',
  technique: [],
  primary: [],
  secondary: [],
  difficulty: 1,
  equipment: ['none'],
  goals: ['hypertrophy'],
  sports: ['gym'],
  pattern: 'push_horizontal',
  metric: 'weight_reps',
  rec: { sets: 3, reps: '8-12', restSec: 90 },
  mistakes: [],
  custom: true,
});

export const CustomExerciseForm = () => {
  const { id } = useParams();
  const existing = id ? getExercise(id) : undefined;
  const [e, setE] = useState<Exercise>(existing?.custom ? existing : blank());
  const [tech, setTech] = useState(e.technique.join('\n'));
  const st = useStore();
  const nav = useNavigate();
  const set = (p: Partial<Exercise>) => setE((x) => ({ ...x, ...p }));
  const valid = e.name.trim() && e.primary.length > 0;
  const save = () => {
    st.saveCustomExercise({ ...e, name: e.name.trim(), technique: tech.split('\n').map((t) => t.trim()).filter(Boolean) });
    toast('Ejercicio guardado');
    nav(`/train/exercise/${e.id}`, { replace: true });
  };
  return (
    <div className="screen no-tabbar">
      <TopBar back title={existing ? 'Editar ejercicio' : 'Nuevo ejercicio'} />
      <div className="stack" style={{ ['--gap' as string]: '16px' }}>
        <Field label="Nombre"><input className="input" value={e.name} onChange={(x) => set({ name: x.target.value })} placeholder="Ej.: Remo en máquina convergente" /></Field>
        <Field label="Descripción"><textarea className="textarea" value={e.description} onChange={(x) => set({ description: x.target.value })} /></Field>
        <Field label="Técnica (un paso por línea)"><textarea className="textarea" value={tech} onChange={(x) => setTech(x.target.value)} /></Field>
        <Field label="Cómo se registra">
          <Segmented value={e.metric} onChange={(metric) => set({ metric: metric as MetricType })} options={[{ id: 'weight_reps', label: 'Peso × reps' }, { id: 'reps', label: 'Reps' }, { id: 'time', label: 'Tiempo' }]} />
        </Field>
        <Field label="Músculos principales"><ChipSelect multi value={e.primary} onChange={(v) => set({ primary: v as MuscleId[] })} options={MUSCLES.map((m) => ({ id: m.id, label: m.name }))} /></Field>
        <Field label="Músculos secundarios"><ChipSelect multi value={e.secondary} onChange={(v) => set({ secondary: v as MuscleId[] })} options={MUSCLES.filter((m) => !e.primary.includes(m.id)).map((m) => ({ id: m.id, label: m.name }))} /></Field>
        <Field label="Patrón de movimiento" hint="Se usa para proponer sustituciones.">
          <select className="select" value={e.pattern} onChange={(x) => set({ pattern: x.target.value as MovementPattern })}>
            {Object.entries(PATTERN_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Material"><ChipSelect multi value={e.equipment} onChange={(v) => set({ equipment: (v as EquipmentId[]).length ? (v as EquipmentId[]) : ['none'] })} options={EQUIPMENT.map((x) => ({ id: x.id, label: x.name }))} /></Field>
        <Field label="Dificultad"><Segmented value={String(e.difficulty)} onChange={(v) => set({ difficulty: Number(v) as 1 | 2 | 3 })} options={[{ id: '1', label: 'Fácil' }, { id: '2', label: 'Medio' }, { id: '3', label: 'Difícil' }]} /></Field>
        <Field label="Objetivos"><ChipSelect multi value={e.goals} onChange={(v) => set({ goals: v as GoalId[] })} options={GOALS.map((g) => ({ id: g.id, label: g.name }))} /></Field>
        <Field label="Deportes"><ChipSelect multi value={e.sports} onChange={(v) => set({ sports: v as SportId[] })} options={SPORTS.map((s) => ({ id: s.id, label: s.name }))} /></Field>
        <div className="grid-3">
          <Field label="Series"><Stepper value={e.rec.sets} onChange={(sets) => set({ rec: { ...e.rec, sets } })} min={1} max={10} /></Field>
          <Field label="Reps"><input className="input" value={e.rec.reps} onChange={(x) => set({ rec: { ...e.rec, reps: x.target.value } })} /></Field>
          <Field label="Desc. (s)"><input className="input" inputMode="numeric" value={e.rec.restSec} onChange={(x) => set({ rec: { ...e.rec, restSec: Number(x.target.value) || 0 } })} /></Field>
        </div>
        {existing?.custom && (
          <button className="btn danger" onClick={async () => { if (await confirmAction('¿Eliminar ejercicio?', { detail: 'Los entrenamientos que lo usan lo mostrarán como eliminado.', danger: true, ok: 'Eliminar' })) { st.deleteCustomExercise(e.id); nav('/train/library', { replace: true }); } }}>
            <Trash2 size={16} /> Eliminar ejercicio
          </button>
        )}
      </div>
      <div className="action-bar"><button className="btn primary lg block" disabled={!valid} onClick={save}>Guardar ejercicio</button></div>
    </div>
  );
};
