import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft } from 'lucide-react';
import type { UserProfile } from '@/domain/types';
import { useStore } from '@/store/store';
import { loadDemo } from '@/store/demo';
import { requestPersistentStorage } from '@/store/backup';
import { uid } from '@/utils/id';
import { Bar, Switch } from '@/ui/ui';
import { BrandLockup } from '@/components/Logo';
import { HeroPhoto } from '@/components/Art';
import { DEFAULT_AVATAR } from '@/components/Avatar';
import { AvailabilityFields, AvatarEditor, BasicFields, GoalSportFields, LevelFields, LimitFields } from '../profile/fields';

const blank = (): UserProfile => ({
  id: uid('user'),
  name: '',
  sex: 'unspecified',
  avatar: DEFAULT_AVATAR,
  level: 'beginner',
  experienceYears: 0,
  goals: ['health'],
  sports: ['gym'],
  availableDays: [0, 2, 4],
  sessionMinutes: 45,
  equipment: ['none'],
  place: 'gym',
  dislikedExercises: [],
  avoidMuscles: [],
  limitationsNote: '',
  createdAt: new Date().toISOString(),
});

const STEPS = [
  { title: 'Empecemos', sub: 'Tu nombre y tu avatar.' },
  { title: 'Tus datos', sub: 'Todo es opcional y editable.' },
  { title: 'Tu nivel', sub: 'Para ajustar volumen y ejercicios.' },
  { title: 'Objetivos y deportes', sub: 'Elige todo lo que te interese.' },
  { title: 'Disponibilidad', sub: 'Cuándo, cuánto y con qué entrenas.' },
  { title: 'Precauciones', sub: 'Lo que el coach debe tener en cuenta.' },
];

export const Onboarding = () => {
  const [step, setStep] = useState(-1);
  const [p, setP] = useState<UserProfile>(blank);
  const [demo, setDemo] = useState(false);
  const setProfile = useStore((s) => s.setProfile);
  const nav = useNavigate();
  const set = (patch: Partial<UserProfile>) => setP((x) => ({ ...x, ...patch }));

  const finish = () => {
    setProfile({ ...p, name: p.name.trim() || 'Atleta', goals: p.goals.length ? p.goals : ['health'], sports: p.sports.length ? p.sports : ['gym'] });
    if (demo) loadDemo();
    void requestPersistentStorage();
    nav('/', { replace: true });
  };

  if (step === -1)
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
        <HeroPhoto id="welcome" height={Math.min(420, typeof window !== 'undefined' ? window.innerHeight * 0.5 : 380)} />
        <div className="screen no-tabbar grow" style={{ display: 'flex', flexDirection: 'column', paddingTop: 0, marginTop: -40, position: 'relative' }}>
          <BrandLockup />
          <p className="center text-2 mt-8">Entrena. Progresa. Supera tus límites.</p>
          <div className="stack mt-24" style={{ ['--gap' as string]: '10px', alignSelf: 'center' }}>
            {['Entrenador inteligente', 'Todos tus deportes', 'Sin suscripciones', 'Funciona sin conexión'].map((t) => (
              <div key={t} className="row">
                <Check size={18} color="var(--accent)" strokeWidth={3} />
                <span>{t}</span>
              </div>
            ))}
          </div>
          <div className="grow" style={{ minHeight: 24 }} />
          <button className="btn primary lg block" onClick={() => setStep(0)}>
            Comenzar <ArrowRight size={18} />
          </button>
          <p className="tiny muted center mt-8">Tus datos se guardan solo en este dispositivo.</p>
        </div>
      </div>
    );

  const last = step === STEPS.length - 1;
  return (
    <div className="screen no-tabbar">
      <div className="topbar">
        <button className="icon-btn" aria-label="Atrás" onClick={() => setStep(step - 1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="grow">
          <Bar value={(step + 1) / STEPS.length} />
        </div>
        <span className="small muted kbd-num">
          {step + 1}/{STEPS.length}
        </span>
      </div>
      <h1 className="h1">{STEPS[step].title}</h1>
      <p className="text-2 mt-4" style={{ marginBottom: 20 }}>
        {STEPS[step].sub}
      </p>
      {step === 0 && (
        <div className="stack">
          <input className="input" autoFocus value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="Tu nombre" aria-label="Nombre" />
          <AvatarEditor p={p} set={set} />
        </div>
      )}
      {step === 1 && <BasicFields p={p} set={set} />}
      {step === 2 && <LevelFields p={p} set={set} />}
      {step === 3 && <GoalSportFields p={p} set={set} />}
      {step === 4 && <AvailabilityFields p={p} set={set} />}
      {step === 5 && (
        <div className="stack">
          <LimitFields p={p} set={set} />
          <div className="card row">
            <div className="grow">
              <div className="h3">Cargar datos de demostración</div>
              <div className="small muted">10 semanas de ejemplo para explorar gráficas y récords. Se marcan como demo y puedes borrarlos cuando quieras.</div>
            </div>
            <Switch on={demo} onChange={setDemo} label="Datos de demostración" />
          </div>
        </div>
      )}
      <div className="action-bar">
        <button className="btn primary lg block" onClick={() => (last ? finish() : setStep(step + 1))}>
          {last ? 'Empezar' : 'Continuar'} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};
