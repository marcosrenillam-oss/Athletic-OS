import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { UserProfile } from '@/domain/types';
import { useStore } from '@/store/store';
import { Segmented, TopBar, toast } from '@/ui/ui';
import { AvailabilityFields, AvatarEditor, BasicFields, GoalSportFields, LevelFields, LimitFields } from './fields';
import { exerciseName } from '@/engine/exerciseLookup';
import { X } from 'lucide-react';

type Tab = 'avatar' | 'datos' | 'deporte' | 'limites';

export const ProfileEdit = () => {
  const profile = useStore((s) => s.profile)!;
  const update = useStore((s) => s.updateProfile);
  const [p, setP] = useState<UserProfile>(profile);
  const [tab, setTab] = useState<Tab>('datos');
  const nav = useNavigate();
  const set = (patch: Partial<UserProfile>) => setP((x) => ({ ...x, ...patch }));
  const save = () => {
    update({ ...p, name: p.name.trim() || profile.name });
    toast('Perfil guardado');
    nav(-1);
  };
  return (
    <div className="screen no-tabbar">
      <TopBar back title="Editar perfil" />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { id: 'datos', label: 'Datos' },
          { id: 'avatar', label: 'Avatar' },
          { id: 'deporte', label: 'Deporte' },
          { id: 'limites', label: 'Precauciones' },
        ]}
      />
      <div className="mt-16">
        {tab === 'avatar' && <AvatarEditor p={p} set={set} />}
        {tab === 'datos' && (
          <div className="stack">
            <BasicFields p={p} set={set} />
            <LevelFields p={p} set={set} />
          </div>
        )}
        {tab === 'deporte' && (
          <div className="stack">
            <GoalSportFields p={p} set={set} />
            <AvailabilityFields p={p} set={set} />
          </div>
        )}
        {tab === 'limites' && (
          <div className="stack">
            <LimitFields p={p} set={set} />
            <div className="field">
              <label>Ejercicios descartados</label>
              {p.dislikedExercises.length === 0 ? (
                <p className="small muted">Ninguno. Puedes descartar ejercicios desde su ficha en la biblioteca.</p>
              ) : (
                <div className="chips">
                  {p.dislikedExercises.map((id) => (
                    <button key={id} className="chip" onClick={() => set({ dislikedExercises: p.dislikedExercises.filter((x) => x !== id) })}>
                      {exerciseName(id)} <X size={14} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="action-bar">
        <button className="btn primary lg block" onClick={save}>
          Guardar cambios
        </button>
      </div>
    </div>
  );
};
