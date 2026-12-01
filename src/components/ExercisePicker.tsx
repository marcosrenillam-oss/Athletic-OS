import { useMemo, useState } from 'react';
import { Heart, Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { EquipmentId, Exercise, MuscleId } from '@/domain/types';
import { MUSCLE_GROUPS, MUSCLES, muscleById, EQUIPMENT, equipmentName } from '@/data/catalog';
import { allExercises } from '@/engine/exerciseLookup';
import { hasEquipment, substitutes } from '@/engine/substitutions';
import { useStore } from '@/store/store';
import { Chip, Sheet, Switch } from '@/ui/ui';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export interface ExerciseFilters {
  q: string;
  group: string | null;
  equipment: EquipmentId | null;
  onlyMine: boolean; // solo con mi material
  favorites: boolean;
  difficulty: number | null;
}

export const filterExercises = (list: Exercise[], f: ExerciseFilters, myEquipment: EquipmentId[], favorites: string[]) => {
  const q = norm(f.q.trim());
  return list
    .filter((e) => !q || norm(e.name).includes(q) || e.primary.some((m) => norm(muscleById(m).name).includes(q)))
    .filter((e) => !f.group || [...e.primary].some((m) => muscleById(m).group === f.group))
    .filter((e) => !f.equipment || e.equipment.includes(f.equipment))
    .filter((e) => !f.onlyMine || hasEquipment(e, myEquipment))
    .filter((e) => !f.favorites || favorites.includes(e.id))
    .filter((e) => !f.difficulty || e.difficulty === f.difficulty)
    .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)) || a.name.localeCompare(b.name, 'es'));
};

export const ExerciseRow = ({ e, onClick, right }: { e: Exercise; onClick: () => void; right?: React.ReactNode }) => {
  const favorites = useStore((s) => s.favorites);
  return (
    <button className="list-row" onClick={onClick}>
      <div className="grow">
        <div className="row" style={{ ['--gap' as string]: '6px' }}>
          <span className="bold small ellipsis">{e.name}</span>
          {favorites.includes(e.id) && <Heart size={12} fill="var(--red)" color="var(--red)" />}
          {e.custom && <span className="tag" style={{ ['--c' as string]: 'var(--violet)' }}>Propio</span>}
        </div>
        <div className="tiny muted ellipsis">
          {e.primary.map((m) => muscleById(m).name).join(', ')} · {e.equipment.filter((x) => x !== 'none').map(equipmentName).join(', ') || 'Sin material'}
        </div>
      </div>
      {right ?? <span className="tiny muted">{'●'.repeat(e.difficulty)}</span>}
    </button>
  );
};

export const FilterBar = ({ f, set }: { f: ExerciseFilters; set: (f: ExerciseFilters) => void }) => (
  <div className="stack" style={{ ['--gap' as string]: '10px' }}>
    <div className="search">
      <Search size={17} />
      <input className="input" placeholder="Buscar ejercicio o músculo" value={f.q} onChange={(e) => set({ ...f, q: e.target.value })} aria-label="Buscar" />
    </div>
    <div className="chips scroll">
      <Chip on={f.favorites} onClick={() => set({ ...f, favorites: !f.favorites })} color="var(--red)">
        <Heart size={13} /> Favoritos
      </Chip>
      {MUSCLE_GROUPS.map((g) => (
        <Chip key={g} on={f.group === g} onClick={() => set({ ...f, group: f.group === g ? null : g })}>
          {g}
        </Chip>
      ))}
    </div>
    <div className="chips scroll">
      {EQUIPMENT.filter((e) => e.id !== 'mat').map((e) => (
        <Chip key={e.id} small on={f.equipment === e.id} onClick={() => set({ ...f, equipment: f.equipment === e.id ? null : e.id })} color="var(--cyan)">
          {e.name}
        </Chip>
      ))}
    </div>
  </div>
);

export const emptyFilters = (): ExerciseFilters => ({ q: '', group: null, equipment: null, onlyMine: false, favorites: false, difficulty: null });

export const ExercisePicker = ({ open, onClose, onPick, replacing, title = 'Añadir ejercicio' }: { open: boolean; onClose: () => void; onPick: (id: string) => void; replacing?: string; title?: string }) => {
  const [f, setF] = useState<ExerciseFilters>(emptyFilters);
  const profile = useStore((s) => s.profile);
  const favorites = useStore((s) => s.favorites);
  const custom = useStore((s) => s.customExercises);
  const nav = useNavigate();
  const list = useMemo(() => filterExercises(allExercises(), f, profile?.equipment ?? ['none'], favorites), [f, profile, favorites, custom]);
  const subs = useMemo(() => (replacing ? substitutes(replacing, { limit: 6 }) : []), [replacing]);
  const pick = (id: string) => {
    onPick(id);
    onClose();
    setF(emptyFilters());
  };
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <FilterBar f={f} set={setF} />
      <div className="row between mt-8">
        <span className="small text-2">Solo con mi material</span>
        <Switch label="Solo con mi material" on={f.onlyMine} onChange={(onlyMine) => setF({ ...f, onlyMine })} />
      </div>
      {replacing && subs.length > 0 && !f.q && (
        <>
          <div className="eyebrow mt-16" style={{ marginBottom: 8 }}>
            Sustituciones recomendadas
          </div>
          <div className="list">
            {subs.map((e) => (
              <ExerciseRow key={e.id} e={e} onClick={() => pick(e.id)} />
            ))}
          </div>
        </>
      )}
      <div className="eyebrow mt-16" style={{ marginBottom: 8 }}>
        {list.length} ejercicios
      </div>
      <div className="list">
        {list.slice(0, 80).map((e) => (
          <ExerciseRow key={e.id} e={e} onClick={() => pick(e.id)} />
        ))}
        {list.length === 0 && <div className="empty small">Sin resultados con estos filtros.</div>}
      </div>
      <button className="btn ghost block mt-8" onClick={() => { onClose(); nav('/train/exercise/new'); }}>
        <Plus size={16} /> Crear ejercicio personalizado
      </button>
    </Sheet>
  );
};

export const musclesOf = (ids: MuscleId[]) => ids.map((m) => MUSCLES.find((x) => x.id === m)!.name).join(', ');
