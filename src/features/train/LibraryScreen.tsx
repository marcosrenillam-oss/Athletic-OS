import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useStore } from '@/store/store';
import { allExercises } from '@/engine/exerciseLookup';
import { ExerciseRow, FilterBar, emptyFilters, filterExercises, type ExerciseFilters } from '@/components/ExercisePicker';
import { Segmented, Switch, TopBar } from '@/ui/ui';

export const LibraryScreen = () => {
  const [f, setF] = useState<ExerciseFilters>(emptyFilters);
  const profile = useStore((s) => s.profile)!;
  const favorites = useStore((s) => s.favorites);
  const custom = useStore((s) => s.customExercises);
  const nav = useNavigate();
  const list = useMemo(() => filterExercises(allExercises(), f, profile.equipment, favorites), [f, profile.equipment, favorites, custom]);
  return (
    <div className="screen">
      <TopBar back title="Biblioteca" right={<button className="icon-btn" aria-label="Crear ejercicio" onClick={() => nav('/train/exercise/new')}><Plus size={20} /></button>} />
      <FilterBar f={f} set={setF} />
      <div className="row between mt-8">
        <Segmented
          value={String(f.difficulty ?? 0)}
          onChange={(v) => setF({ ...f, difficulty: Number(v) || null })}
          options={[{ id: '0', label: 'Todos' }, { id: '1', label: 'Fácil' }, { id: '2', label: 'Medio' }, { id: '3', label: 'Difícil' }]}
        />
      </div>
      <div className="row between mt-8">
        <span className="small text-2">Solo con mi material</span>
        <Switch label="Solo con mi material" on={f.onlyMine} onChange={(onlyMine) => setF({ ...f, onlyMine })} />
      </div>
      <div className="eyebrow mt-16" style={{ marginBottom: 8 }}>{list.length} ejercicios</div>
      <div className="list">
        {list.map((e) => <ExerciseRow key={e.id} e={e} onClick={() => nav(`/train/exercise/${e.id}`)} />)}
        {list.length === 0 && <div className="empty small">Sin resultados con estos filtros.</div>}
      </div>
    </div>
  );
};
