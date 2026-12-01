import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import type { UserProfile } from '@/domain/types';
import { useStore } from '@/store/store';
import { loadDemo } from '@/store/demo';
import { requestPersistentStorage } from '@/store/backup';
import { uid } from '@/utils/id';
import { Bar, Switch } from '@/ui/ui';
import { Wordmark } from '@/components/Logo';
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
      <div className="screen no-tabbar" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
        <Wordmark />
        <div className="grow" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div className="eyebrow" style={{ color: 'var(--lime)' }}>
            Tu sistema personal de rendimiento
          </div>
          <h1 className="display" style={{ fontSize: 56, textTransform: 'uppercase', marginTop: 10 }}>
            Entrena.
            <br />
            Registra.
            <br />
            <span style={{ color: 'var(--blue-2)' }}>Progresa.</span>
          </h1>
          <p className="text-2 mt-16" style={{ maxWidth: 360 }}>
            Gimnasio, casa, fútbol, running, natación y más, conectados en un solo lugar. Sin suscripciones y funcionando sin conexión.
          </p>
        </div>
        <button className="btn primary lg block" onClick={() => setStep(0)}>
          Crear mi perfil <ArrowRight size={18} />
        </button>
        <p className="tiny muted center mt-8">Tus datos se guardan solo en este dispositivo.</p>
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
