import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import type { Goal } from '@/domain/types';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { GOAL_KINDS, goalProgress, goalTitle } from '@/engine/goals';
import { Bar, ChipSelect, confirmAction, Empty, Field, Sheet, Stepper, TopBar } from '@/ui/ui';
import { exerciseName } from '@/engine/exerciseLookup';
import { formatDate } from '@/utils/date';
import { fromUserWeight, toUserWeight, weightUnit } from '@/utils/format';

export const GoalsScreen = () => {
  const goals = useStore((s) => s.goals);
  const logs = useStore((s) => s.logs);
  const { records } = useDerived();
  const [edit, setEdit] = useState<Partial<Goal> | null>(null);
  return (
    <div className="screen">
      <TopBar back title="Objetivos" right={<button className="icon-btn" aria-label="Nuevo objetivo" onClick={() => setEdit({ kind: 'weekly_sessions', target: 3 })}><Plus size={20} /></button>} />
      {goals.length === 0 ? (
        <Empty icon={<Target size={22} />} title="Sin objetivos" text="Define metas medibles: se actualizan solas con tus entrenamientos." action={<button className="btn primary" onClick={() => setEdit({ kind: 'weekly_sessions', target: 3 })}>Crear objetivo</button>} />
      ) : (
        <div className="stack">
          {goals.map((g) => {
            const pr = goalProgress(g, logs, records);
            return (
              <button key={g.id} className="card tap" onClick={() => setEdit(g)}>
                <div className="row between">
                  <div className="bold">{goalTitle(g)}</div>
                  {pr.done && <CheckCircle2 size={18} color="var(--green)" />}
                </div>
                <div className="row between small muted mt-4">
                  <span>{GOAL_KINDS.find((k) => k.id === g.kind)?.name}</span>
                  <span className="kbd-num">{pr.label}</span>
                </div>
                <div className="mt-8"><Bar value={pr.ratio} color={pr.done ? 'var(--green)' : 'var(--blue)'} /></div>
                {g.deadline && <div className="tiny muted mt-8">Fecha límite: {formatDate(g.deadline, { year: true })}</div>}
              </button>
            );
          })}
        </div>
      )}
      <GoalSheet goal={edit} onClose={() => setEdit(null)} />
    </div>
  );
};

const GoalSheet = ({ goal, onClose }: { goal: Partial<Goal> | null; onClose: () => void }) => {
  const save = useStore((s) => s.saveGoal);
  const del = useStore((s) => s.deleteGoal);
  const logs = useStore((s) => s.logs);
  const [g, setG] = useState<Partial<Goal>>({});
  const key = goal?.id ?? (goal ? 'new' : null);
  const [lastKey, setLastKey] = useState<string | null>(null);
  if (key !== lastKey) {
    setLastKey(key);
    setG(goal ?? {});
  }
  const trained = useMemo(() => {
    const ids = new Set<string>();
    for (const l of logs) for (const e of l.gym?.exercises ?? []) if (e.sets.some((s) => (s.weightKg ?? 0) > 0)) ids.add(e.exerciseId);
    return [...ids];
  }, [logs]);
  if (!goal) return null;
  const valid = g.kind && (g.target ?? 0) > 0 && (g.kind !== 'exercise_weight' || g.exerciseId) && (g.kind !== 'custom' || g.title);
  return (
    <Sheet
      open
      onClose={onClose}
      title={goal.id ? 'Editar objetivo' : 'Nuevo objetivo'}
      footer={
        <>
          {goal.id && (
            <button className="btn danger" aria-label="Eliminar" onClick={async () => { if (await confirmAction('¿Eliminar objetivo?', { danger: true, ok: 'Eliminar' })) { del(goal.id!); onClose(); } }}>
              <Trash2 size={18} />
            </button>
          )}
          <button className="btn primary grow" disabled={!valid} onClick={() => { save({ ...(g as Goal), title: goalTitle(g as Goal) }); onClose(); }}>Guardar</button>
        </>
      }
    >
      <div className="stack">
        <Field label="Tipo">
          <ChipSelect value={g.kind ?? 'weekly_sessions'} onChange={(k) => setG({ ...g, kind: k as Goal['kind'] })} options={GOAL_KINDS.map((k) => ({ id: k.id, label: k.name }))} />
        </Field>
        {g.kind === 'custom' && (
          <Field label="Descripción"><input className="input" value={g.title ?? ''} onChange={(e) => setG({ ...g, title: e.target.value })} placeholder="Ej.: Hacer 10 dominadas seguidas" /></Field>
        )}
        {g.kind === 'exercise_weight' && (
          <Field label="Ejercicio" hint={trained.length ? undefined : 'Registra primero un ejercicio con carga.'}>
            <select className="select" value={g.exerciseId ?? ''} onChange={(e) => setG({ ...g, exerciseId: e.target.value })}>
              <option value="">Elegir…</option>
              {trained.map((id) => <option key={id} value={id}>{exerciseName(id)}</option>)}
            </select>
          </Field>
        )}
        <Field label={`Meta (${g.kind === 'exercise_weight' ? weightUnit() : GOAL_KINDS.find((k) => k.id === g.kind)?.unit || 'valor'})`}>
          {g.kind === 'exercise_weight' ? (
            <Stepper value={g.target === undefined ? undefined : toUserWeight(g.target)} onChange={(v) => setG({ ...g, target: fromUserWeight(v) })} step={2.5} decimals={1} min={0} />
          ) : (
            <Stepper value={g.target} onChange={(target) => setG({ ...g, target })} step={g.kind === 'weekly_minutes' ? 15 : 1} decimals={1} min={0} />
          )}
        </Field>
        {g.kind === 'custom' && (
          <Field label="Progreso actual"><Stepper value={g.manualProgress ?? 0} onChange={(manualProgress) => setG({ ...g, manualProgress })} min={0} decimals={1} /></Field>
        )}
        <Field label="Fecha límite (opcional)">
          <input className="input" type="date" value={g.deadline ?? ''} onChange={(e) => setG({ ...g, deadline: e.target.value || undefined })} />
        </Field>
      </div>
    </Sheet>
  );
};
