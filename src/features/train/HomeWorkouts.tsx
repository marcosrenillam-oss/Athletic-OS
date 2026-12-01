import { useMemo, useState } from 'react';
import { Play, Shuffle } from 'lucide-react';
import type { EquipmentId, GoalId } from '@/domain/types';
import { useStore } from '@/store/store';
import { generateOptions, FOCUS_NAMES, type Focus } from '@/engine/generator';
import { requestFromProfile } from '@/engine/planner';
import { exerciseName } from '@/engine/exerciseLookup';
import { ChipSelect, cssVar, Field, TopBar } from '@/ui/ui';
import { useStartTemplate } from './useStartPlan';

const HOME_EQUIP: { id: EquipmentId; label: string }[] = [
  { id: 'dumbbells', label: 'Mancuernas' },
  { id: 'bands', label: 'Bandas' },
  { id: 'bench', label: 'Banco' },
  { id: 'pullup_bar', label: 'Barra dominadas' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'box', label: 'Cajón' },
  { id: 'jump_rope', label: 'Comba' },
  { id: 'trx', label: 'TRX' },
];
const HOME_GOALS: GoalId[] = ['strength', 'hypertrophy', 'endurance', 'cardio', 'core', 'mobility', 'conditioning'];
const GOAL_LABEL: Partial<Record<GoalId, string>> = { strength: 'Fuerza', hypertrophy: 'Hipertrofia', endurance: 'Resistencia', cardio: 'Cardio', core: 'Core', mobility: 'Movilidad', conditioning: 'Acondicionamiento' };

/** Sesiones en casa generadas al momento según material, objetivo y tiempo. */
export const HomeWorkouts = () => {
  const profile = useStore((s) => s.profile)!;
  const start = useStartTemplate();
  const [minutes, setMinutes] = useState(profile.sessionMinutes <= 60 ? profile.sessionMinutes : 30);
  const [goal, setGoal] = useState<GoalId>(HOME_GOALS.includes(profile.goals[0]) ? profile.goals[0] : 'conditioning');
  const [equip, setEquip] = useState<EquipmentId[]>(profile.equipment.filter((e) => HOME_EQUIP.some((h) => h.id === e)));
  const [focus, setFocus] = useState<Focus>('full');
  const [seed, setSeed] = useState(1);
  const options = useMemo(
    () => generateOptions(requestFromProfile(profile, { sport: 'home', goal, minutes: [15, 20, 30, 45, 60].includes(minutes) ? minutes : 30, equipment: ['none', ...equip], focus: goal === 'core' ? 'core' : focus, seed })),
    [profile, goal, minutes, equip, focus, seed],
  );
  return (
    <div className="screen">
      <TopBar back title="Entrenar en casa" right={<button className="icon-btn" aria-label="Otras opciones" onClick={() => setSeed(seed + 1)}><Shuffle size={18} /></button>} />
      <div className="stack">
        <Field label="Tiempo">
          <ChipSelect value={String(minutes)} onChange={(v) => setMinutes(Number(v))} options={[15, 20, 30, 45, 60].map((m) => ({ id: String(m), label: `${m} min` }))} />
        </Field>
        <Field label="Objetivo">
          <ChipSelect value={goal} onChange={(v) => setGoal(v as GoalId)} options={HOME_GOALS.map((g) => ({ id: g, label: GOAL_LABEL[g]! }))} />
        </Field>
        <Field label="Zona">
          <ChipSelect value={focus} onChange={(v) => setFocus(v as Focus)} options={(['full', 'upper', 'lower', 'core'] as Focus[]).map((f) => ({ id: f, label: FOCUS_NAMES[f] }))} />
        </Field>
        <Field label="Material (sin seleccionar = sin material)">
          <ChipSelect multi value={equip} onChange={(v) => setEquip(v as EquipmentId[])} options={HOME_EQUIP.map((e) => ({ id: e.id, label: e.label }))} />
        </Field>
      </div>
      <div className="section stack">
        {options.map((o) => (
          <div key={o.id} className="card accent" style={cssVar({ c: 'var(--cyan)' })}>
            <div className="row between">
              <div className="h3">{o.name}</div>
              <span className="tag">~{o.plan.minutes} min</span>
            </div>
            <p className="small muted mt-4">{o.difference}</p>
            <div className="small text-2 mt-8">{o.plan.exercises.map((e) => exerciseName(e.exerciseId)).join(' · ')}</div>
            <button className="btn primary sm mt-16" onClick={() => start({ plan: { ...o.plan, sport: 'home' } })}><Play size={14} /> Empezar</button>
          </div>
        ))}
        {options.length === 0 && <p className="small muted">No hay suficientes ejercicios con estos filtros. Añade material o cambia el objetivo.</p>}
      </div>
    </div>
  );
};
