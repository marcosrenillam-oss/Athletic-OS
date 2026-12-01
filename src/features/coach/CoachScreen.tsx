import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BrainCircuit, CalendarDays, ChevronRight, Ellipsis, HeartPulse, House, Layers, RotateCcw, Send, Sparkles, Trophy, Zap } from 'lucide-react';
import type { EquipmentId, GoalId, SportId } from '@/domain/types';
import { useStore } from '@/store/store';
import { parseIntent, requestFromProfile, type ParsedIntent } from '@/engine/planner';
import { loadStatus, shouldGoEasy } from '@/engine/load';
import { FOCUS_NAMES, generateOptions, type Focus } from '@/engine/generator';
import { GOALS, SPORTS, WEEKDAYS } from '@/data/catalog';
import { Avatar } from '@/components/Avatar';
import { ChipSelect, cssVar, Field, Segmented } from '@/ui/ui';
import { useCoach } from './coachState';

const EXAMPLES = [
  'Quiero mejorar mi fuerza',
  'Quiero ganar velocidad para fútbol',
  'Entrenar en casa 25 minutos sin material',
  'Combinar gimnasio, fútbol y running',
  'Una planificación de cuatro días',
  'Sesión rápida de movilidad',
  'Mejorar mi resistencia corriendo',
  'Rutina para principiantes',
];

const SESSION_SPORTS: SportId[] = ['gym', 'home', 'calisthenics', 'football', 'running', 'swimming', 'cycling', 'mobility'];
const GYM_EQUIP: EquipmentId[] = ['none', 'barbell', 'dumbbells', 'bench', 'machines', 'cable', 'pullup_bar', 'kettlebell', 'dip_station', 'box'];

export const CoachScreen = () => {
  const profile = useStore((s) => s.profile)!;
  const logs = useStore((s) => s.logs);
  const recovery = useStore((s) => s.recovery);
  const coach = useCoach();
  const nav = useNavigate();
  const [qs, setQs] = useSearchParams();
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const load = loadStatus(logs, recovery);
  const easy = shouldGoEasy(load);

  const greet = coach.messages.length
    ? coach.messages
    : [
        {
          from: 'coach' as const,
          text: `¿Qué quieres entrenar hoy, ${profile.name}? Te propongo opciones adaptadas a tu nivel, tu material y tu tiempo.${easy ? ` Ojo: ${load.advice.charAt(0).toLowerCase()}${load.advice.slice(1)}` : ''}`,
        },
      ];

  const ask = (q: string) => {
    if (!q.trim()) return;
    const intent = parseIntent(q);
    // Completar con el perfil
    if (!intent.sport) intent.sport = profile.place === 'home' ? 'home' : profile.sports.find((s) => SESSION_SPORTS.includes(s)) ?? 'gym';
    if (!intent.goal) intent.goal = profile.goals[0];
    if (intent.kind !== 'session' && !intent.sports) intent.sports = profile.sports.filter((s) => SESSION_SPORTS.includes(s)).slice(0, 3);
    const reply = intent.understood.length
      ? 'Entendido. Ajusta lo que quieras y te muestro las opciones.'
      : 'No he identificado detalles concretos, así que parto de tu perfil. Ajusta lo que necesites.';
    coach.set({ messages: [...greet, { from: 'user', text: q }, { from: 'coach', text: reply, chips: intent.understood }], intent });
    setText('');
  };

  useEffect(() => {
    const q = qs.get('q');
    if (q) {
      ask(q);
      setQs({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [coach.messages.length]);

  const inputRef = useRef<HTMLInputElement>(null);
  const QUICK = [
    { icon: CalendarDays, c: 'var(--blue-2)', label: 'Plan semanal completo', q: 'Quiero una planificación semanal combinando mis deportes' },
    { icon: House, c: 'var(--text)', label: 'Entrenamiento en casa', q: `Entrenar en casa ${profile.sessionMinutes <= 60 ? profile.sessionMinutes : 30} minutos` },
    { icon: Trophy, c: 'var(--gold)', label: 'Mejorar mi físico', q: 'Quiero mejorar mi físico y ganar músculo' },
    { icon: Zap, c: 'var(--gold)', label: 'Ganar velocidad', q: 'Quiero ganar velocidad' },
    { icon: Sparkles, c: 'var(--violet)', label: 'Movilidad rápida', q: 'Sesión rápida de movilidad 15 minutos' },
  ];
  return (
    <div className="screen">
      <div className="topbar" style={{ alignItems: 'flex-start' }}>
        <div className="title">
          <h1 className="h1">Smart Coach</h1>
          <div className="small muted mt-4">Tu entrenador inteligente</div>
        </div>
        {coach.messages.length > 0 && (
          <button className="icon-btn" aria-label="Nueva conversación" onClick={() => coach.set({ messages: [], intent: null })}>
            <RotateCcw size={18} />
          </button>
        )}
      </div>

      <div className="chips scroll" style={{ marginBottom: 18 }}>
        {[
          { icon: CalendarDays, label: 'Calendario', to: '/coach/calendar' },
          { icon: Layers, label: 'Programas', to: '/coach/programs' },
          { icon: HeartPulse, label: 'Recuperación', to: '/coach/recovery' },
        ].map(({ icon: Icon, label, to }) => (
          <button key={to} className="chip" onClick={() => nav(to)}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="stack" style={{ ['--gap' as string]: '10px' }}>
        {greet.map((m, i) => (
          <Bubble key={i} from={m.from}>
            {m.text}
            {m.chips && m.chips.length > 0 && (
              <div className="row wrap mt-8" style={{ ['--gap' as string]: '6px' }}>
                {m.chips.map((c) => (
                  <span key={c} className="tag" style={cssVar({ c: 'var(--accent)' })}>
                    {c}
                  </span>
                ))}
              </div>
            )}
          </Bubble>
        ))}
        {coach.intent && <IntentPanel key={coach.messages.length} intent={coach.intent} easy={easy} onGo={(path) => nav(path)} />}
        <div ref={endRef} />
      </div>

      {!coach.intent && (
        <div className="stack mt-16" style={{ ['--gap' as string]: '10px', paddingLeft: 46 }}>
          {QUICK.map(({ icon: Icon, c, label, q }) => (
            <button key={label} className="pill-row" onClick={() => ask(q)}>
              <Icon size={20} color={c} />
              <span className="grow">{label}</span>
            </button>
          ))}
          <button className="pill-row" onClick={() => inputRef.current?.focus()}>
            <Ellipsis size={20} className="muted" />
            <span className="grow">Otro objetivo…</span>
          </button>
          <div className="chips mt-8">
            {EXAMPLES.slice(0, 4).map((q) => (
              <button key={q} className="chip sm" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        className="search-pill section"
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
      >
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu objetivo…" aria-label="Pide algo al coach" />
        <button className="send-btn" aria-label="Enviar">
          <Send size={18} />
        </button>
      </form>
      <p className="tiny muted center mt-8">El coach funciona con un motor de reglas y un catálogo locales: sin IA generativa, sin conexión y sin costes.</p>
    </div>
  );
};

const Bubble = ({ from, children }: { from: 'coach' | 'user'; children: React.ReactNode }) => {
  const profile = useStore((s) => s.profile)!;
  const coach = from === 'coach';
  return (
    <div className="row" style={{ alignItems: 'flex-end', justifyContent: coach ? 'flex-start' : 'flex-end' }}>
      {coach && (
        <div className="ico" style={{ borderRadius: '50%', background: 'color-mix(in srgb, var(--accent) 16%, var(--surface-1))', color: 'var(--accent)', border: '1.5px solid color-mix(in srgb, var(--accent) 55%, transparent)' }}>
          <BrainCircuit size={18} />
        </div>
      )}
      <div
        className="small"
        style={{
          maxWidth: '82%',
          padding: '10px 13px',
          borderRadius: 18,
          borderBottomLeftRadius: coach ? 4 : 18,
          borderBottomRightRadius: coach ? 18 : 4,
          background: coach ? 'var(--surface-1)' : 'var(--primary-bg)',
          color: coach ? 'var(--text)' : 'var(--primary-ink)',
          border: coach ? '1px solid var(--line)' : 0,
        }}
      >
        {children}
      </div>
      {!coach && <Avatar config={profile.avatar} size={30} ring={false} />}
    </div>
  );
};

const IntentPanel = ({ intent, easy, onGo }: { intent: ParsedIntent; easy: boolean; onGo: (path: string) => void }) => {
  const profile = useStore((s) => s.profile)!;
  const coach = useCoach();
  const [kind, setKind] = useState(intent.kind);
  const [sport, setSport] = useState<SportId>(intent.sport ?? 'gym');
  const [sports, setSports] = useState<SportId[]>(intent.sports?.length ? intent.sports : [intent.sport ?? 'gym']);
  const [goal, setGoal] = useState<GoalId>(intent.goal ?? profile.goals[0]);
  const [minutes, setMinutes] = useState(intent.minutes ?? profile.sessionMinutes);
  const [focus, setFocus] = useState<Focus>(intent.focus ?? 'full');
  const [days, setDays] = useState<number[]>(() => {
    const base = profile.availableDays.length ? profile.availableDays : [0, 2, 4];
    if (!intent.daysPerWeek) return base;
    const all = [0, 2, 4, 1, 3, 5, 6];
    return [...new Set([...base, ...all])].slice(0, intent.daysPerWeek).sort();
  });
  const [lighter, setLighter] = useState(easy);

  const equipFor = (s: SportId): EquipmentId[] => (intent.equipment ? intent.equipment : s === 'gym' ? [...new Set([...profile.equipment, ...GYM_EQUIP])] : profile.equipment);

  const go = () => {
    if (kind === 'session') {
      const req = requestFromProfile(profile, { sport, goal, minutes, focus, equipment: equipFor(sport), level: intent.level, easy: lighter });
      coach.set({ request: req, options: generateOptions(req) });
      onGo('/coach/result');
    } else {
      coach.set({
        planInput: { kind, days, sports, goal, minutes, equipment: intent.equipment ?? profile.equipment, level: intent.level ?? profile.level, avoid: profile.avoidMuscles, disliked: profile.dislikedExercises, seed: 1 },
      });
      onGo('/coach/plan');
    }
  };

  const strength = ['gym', 'home', 'calisthenics'].includes(sport);
  return (
    <div className="card" style={{ marginLeft: 46 }}>
      <div className="stack" style={{ ['--gap' as string]: '14px' }}>
        <Segmented value={kind} onChange={setKind} options={[{ id: 'session', label: 'Sesión' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mes' }]} />
        {kind === 'session' ? (
          <Field label="Deporte">
            <ChipSelect value={sport} onChange={(v) => setSport(v as SportId)} options={SPORTS.filter((s) => SESSION_SPORTS.includes(s.id)).map((s) => ({ id: s.id, label: s.name, color: s.color }))} />
          </Field>
        ) : (
          <>
            <Field label="Deportes a combinar">
              <ChipSelect multi value={sports} onChange={(v) => setSports((v as SportId[]).length ? (v as SportId[]) : sports)} options={SPORTS.filter((s) => SESSION_SPORTS.includes(s.id)).map((s) => ({ id: s.id, label: s.name, color: s.color }))} />
            </Field>
            <Field label={`Días (${days.length})`}>
              <div className="row" style={{ ['--gap' as string]: '6px' }}>
                {WEEKDAYS.map((d, i) => (
                  <button key={i} className={`chip ${days.includes(i) ? 'on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0 }} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())}>
                    {d}
                  </button>
                ))}
              </div>
            </Field>
          </>
        )}
        <Field label="Objetivo">
          <ChipSelect value={goal} onChange={(v) => setGoal(v as GoalId)} options={GOALS.map((g) => ({ id: g.id, label: g.name }))} scroll />
        </Field>
        <Field label="Duración por sesión">
          <ChipSelect value={String(minutes)} onChange={(v) => setMinutes(Number(v))} options={[15, 20, 25, 30, 45, 60, 75, 90].map((m) => ({ id: String(m), label: `${m}'` }))} scroll />
        </Field>
        {kind === 'session' && strength && (
          <Field label="Zona">
            <ChipSelect value={focus} onChange={(v) => setFocus(v as Focus)} options={(Object.keys(FOCUS_NAMES) as Focus[]).map((f) => ({ id: f, label: FOCUS_NAMES[f] }))} scroll />
          </Field>
        )}
        {kind === 'session' && (
          <label className="row small">
            <input type="checkbox" checked={lighter} onChange={(e) => setLighter(e.target.checked)} style={{ width: 18, height: 18 }} />
            <span className="grow">Versión más suave {easy && <span className="muted">(recomendado por tu carga reciente)</span>}</span>
          </label>
        )}
        <button className="btn primary block" disabled={kind !== 'session' && days.length === 0} onClick={go}>
          {kind === 'session' ? 'Ver opciones' : kind === 'week' ? 'Crear plan semanal' : 'Crear plan de 4 semanas'} <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
};
