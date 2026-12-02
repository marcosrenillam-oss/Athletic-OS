import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ChevronRight, CircleDashed, Info, MinusCircle } from 'lucide-react';
import type { MovementPattern, MuscleId, MuscleRankId, SportId } from '@/domain/types';
import { bodyOf } from '@/domain/profile';
import { useStore } from '@/store/store';
import { balance, computeMuscleStatus, MUSCLE_STATE, type MuscleState, type MuscleStatus } from '@/engine/muscles';
import { allExercises } from '@/engine/exerciseLookup';
import { hasEquipment } from '@/engine/substitutions';
import { muscleById, MUSCLE_RANK_NAMES, sportById } from '@/data/catalog';
import { BodyMap } from '@/components/BodyMap';
import { BarChart, HBarList } from '@/components/Charts';
import { cssVar, Segmented, SectionHead, Sheet } from '@/ui/ui';
import { diffDays, formatDate, relativeDay, today } from '@/utils/date';
import { isValidLog } from '@/engine/validity';
import { fmtNumber } from '@/utils/format';

type Mode = 'state' | 'rank' | 'week';
const STATE_ORDER: MuscleState[] = ['good', 'ok', 'low', 'none'];
const STATE_ICON = { good: CheckCircle2, ok: MinusCircle, low: AlertTriangle, none: CircleDashed };
const NO_LOAD = new Set<MovementPattern>(['mobility', 'stretch', 'cardio', 'sprint', 'agility']);
const RANK_ORDER: MuscleRankId[] = ['none', 'beginner', 'good', 'advanced', 'elite'];

export const MusclesScreen = () => {
  const logs = useStore((s) => s.logs);
  const profile = useStore((s) => s.profile)!;
  const colors = useStore((s) => s.settings.rankColors);
  const nav = useNavigate();
  const sex = bodyOf(profile);
  const [mode, setMode] = useState<Mode>('state');
  const [sel, setSel] = useState<MuscleId | null>(null);
  const [detail, setDetail] = useState(false);
  const [help, setHelp] = useState(false);
  const status = useMemo(() => computeMuscleStatus(logs), [logs]);
  const list = Object.values(status);
  const groups = STATE_ORDER.map((st) => ({ st, items: list.filter((m) => m.state === st).sort((a, b) => b.score - a.score) }));
  const noData = list.every((m) => m.total === 0);
  const historyDays = useMemo(() => {
    const first = logs.filter(isValidLog).map((l) => l.date).sort()[0];
    return first ? diffDays(today(), first) + 1 : 0;
  }, [logs]);
  const byLevel = [...list].filter((m) => m.total > 0).sort((a, b) => b.level - a.level || b.levelProgress - a.levelProgress);

  const maxLast7 = Math.max(1, ...list.map((s) => s.last7));
  const fills: Partial<Record<MuscleId, string>> = {};
  const opacity: Partial<Record<MuscleId, number>> = {};
  for (const s of list) {
    if (mode === 'state') fills[s.id] = MUSCLE_STATE[s.state].color;
    else if (mode === 'rank') fills[s.id] = colors[s.rank];
    else {
      fills[s.id] = s.last7 ? 'var(--blue)' : MUSCLE_STATE.none.color;
      opacity[s.id] = s.last7 ? 0.3 + 0.7 * (s.last7 / maxLast7) : 1;
    }
  }

  const open = (m: MuscleId) => {
    setSel(m);
    setDetail(true);
  };
  const bal = balance(status);
  const ratio = (a: number, b: number) => (a + b === 0 ? null : a / (a + b));

  return (
    <div className="screen">
      <div className="topbar" style={{ alignItems: 'flex-start' }}>
        <div className="title">
          <h1 className="h1">Músculos</h1>
          <div className="small muted mt-4">Según todo lo que entrenas, en cualquier deporte</div>
        </div>
        <button className="icon-btn" aria-label="Cómo se calcula" onClick={() => setHelp(true)}>
          <Info size={18} />
        </button>
      </div>

      {!noData && (
        <div className="grid-3" style={{ marginBottom: 14 }}>
          {(['good', 'ok', 'low'] as MuscleState[]).map((st) => {
            const Icon = STATE_ICON[st];
            const n = groups.find((g) => g.st === st)!.items.length;
            return (
              <div key={st} className="card tight center" style={{ borderColor: `color-mix(in srgb, ${MUSCLE_STATE[st].color} 40%, transparent)` }}>
                <Icon size={18} color={MUSCLE_STATE[st].color} style={{ margin: '0 auto' }} />
                <div className="num mt-4" style={{ fontSize: 26 }}>{n}</div>
                <div className="tiny muted">{MUSCLE_STATE[st].name}</div>
              </div>
            );
          })}
        </div>
      )}

      <Segmented value={mode} onChange={setMode} options={[{ id: 'state', label: 'Estado' }, { id: 'rank', label: 'Nivel' }, { id: 'week', label: '7 días' }]} />

      <div className="card mt-16" style={{ background: 'radial-gradient(70% 60% at 50% 35%, color-mix(in srgb, var(--blue) 10%, var(--surface-1)), var(--surface-1))' }}>
        <div className="row" style={{ justifyContent: 'center', ['--gap' as string]: '4px' }}>
          <div className="center">
            <BodyMap sex={sex} view="front" fills={fills} opacity={opacity} selected={sel} onSelect={open} height={320} />
            <div className="tiny muted">Frontal</div>
          </div>
          <div className="center">
            <BodyMap sex={sex} view="back" fills={fills} opacity={opacity} selected={sel} onSelect={open} height={320} />
            <div className="tiny muted">Trasera</div>
          </div>
        </div>
        <div className="row wrap mt-8" style={{ ['--gap' as string]: '10px', justifyContent: 'center' }}>
          {mode === 'state' &&
            STATE_ORDER.map((st) => (
              <span key={st} className="row tiny" style={{ ['--gap' as string]: '5px' }}>
                <span className="dot" style={{ background: MUSCLE_STATE[st].color, width: 10, height: 10 }} /> {MUSCLE_STATE[st].name}
              </span>
            ))}
          {mode === 'rank' &&
            RANK_ORDER.map((r) => (
              <span key={r} className="row tiny" style={{ ['--gap' as string]: '5px' }}>
                <span className="dot" style={{ background: colors[r], width: 10, height: 10 }} /> {MUSCLE_RANK_NAMES[r]}
              </span>
            ))}
          {mode === 'week' && <span className="tiny muted">Más intenso = más trabajo en los últimos 7 días</span>}
        </div>
      </div>
      <p className="tiny muted center mt-8">Toca un músculo para ver su ficha.</p>
      {!noData && historyDays < 7 && (
        <div className="card tight mt-8 small text-2">
          Valoración provisional: llevas {historyDays} {historyDays === 1 ? 'día' : 'días'} registrando. Ya cuenta todo lo que haces (también running, fútbol o natación) y se afina a partir de la primera semana.
        </div>
      )}

      {noData ? (
        <div className="card section">
          <div className="h3">Registra tu primer entrenamiento</div>
          <p className="small text-2 mt-4">Desde la primera sesión, de cualquier deporte (gimnasio, running, fútbol, natación, ciclismo…), verás qué músculos trabajas, su nivel y cuáles conviene reforzar.</p>
        </div>
      ) : mode === 'rank' ? (
        <div className="section">
          <SectionHead title="Nivel por músculo" />
          <p className="tiny muted" style={{ marginTop: -6, marginBottom: 10 }}>Sube con todo el trabajo que acumulas, en cualquier deporte.</p>
          <div className="list">
            {byLevel.map((m) => (
              <LevelRow key={m.id} m={m} color={colors[m.rank]} onClick={() => open(m.id)} />
            ))}
          </div>
        </div>
      ) : (
        groups
          .filter((g) => g.items.length)
          .map((g) => {
            const Icon = STATE_ICON[g.st];
            return (
              <div key={g.st} className="section">
                <div className="section-head">
                  <h2 className="h3 row" style={{ ['--gap' as string]: '8px' }}>
                    <Icon size={18} color={MUSCLE_STATE[g.st].color} /> {g.st === 'good' ? 'Estás bien en' : g.st === 'ok' ? 'Regular en' : g.st === 'low' ? 'A mejorar' : 'Sin trabajar últimamente'}
                  </h2>
                  <span className="tiny muted">{g.items.length}</span>
                </div>
                <div className="list">
                  {g.items.map((m) => (
                    <MuscleRow key={m.id} m={m} onClick={() => open(m.id)} />
                  ))}
                </div>
              </div>
            );
          })
      )}

      {!noData && (
        <div className="section">
          <SectionHead title="Equilibrio" />
          <div className="card stack">
            {(
              [
                ['Empuje', 'Tirón', 'Empuje / tirón', ratio(bal.push, bal.pull)],
                ['Cuádriceps', 'Cadena posterior', 'Delante / detrás de la pierna', ratio(bal.anterior, bal.posterior)],
                ['Tren superior', 'Tren inferior', 'Superior / inferior', ratio(bal.upper, bal.lower)],
              ] as [string, string, string, number | null][]
            ).map(([a, b, title, r]) => (
              <div key={title}>
                <div className="row between tiny muted">
                  <span>{a}</span>
                  <span className="bold text-2">{title}</span>
                  <span>{b}</span>
                </div>
                {r === null ? (
                  <div className="tiny muted mt-4">Sin datos suficientes</div>
                ) : (
                  <div className="mt-4" style={{ position: 'relative', height: 8, borderRadius: 99, background: 'var(--surface-3)' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${r * 100}%`, background: 'var(--blue)', borderRadius: 99 }} />
                    <div style={{ position: 'absolute', left: '50%', top: -3, bottom: -3, width: 2, background: 'var(--text-2)' }} />
                  </div>
                )}
              </div>
            ))}
            <p className="tiny muted">La línea central es el reparto 50/50. Si estás muy desviado durante semanas, conviene compensar.</p>
          </div>
        </div>
      )}

      <MuscleSheet m={detail && sel ? status[sel] : null} onClose={() => setDetail(false)} sex={sex} onExercise={(id) => nav(`/train/exercise/${id}`)} />

      <Sheet open={help} onClose={() => setHelp(false)} title="Cómo se calcula">
        <div className="stack small text-2">
          <p>
            Cada músculo se valora con <b>todo lo que registras</b>, no solo el gimnasio. No es un escáner corporal ni una valoración física: refleja el trabajo que recibe cada músculo.
          </p>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            <li><b>Gimnasio, casa y calistenia:</b> cada serie efectiva cuenta 1 para el músculo principal y 0,5 para los secundarios.</li>
            <li><b>Running, fútbol, natación, ciclismo y otros deportes:</b> cada 30 minutos suman "series equivalentes" a los músculos que trabaja ese deporte, ajustadas por la intensidad (RPE). En natación también cuenta el estilo.</li>
            <li><b>Movilidad y recuperación</b> no suman carga muscular.</li>
          </ul>
          <p>Con la media semanal de las últimas 4 semanas y el rango orientativo de cada músculo:</p>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            <li><b style={{ color: MUSCLE_STATE.good.color }}>Bien:</b> por encima de la mitad del rango.</li>
            <li><b style={{ color: MUSCLE_STATE.ok.color }}>Regular:</b> entre el mínimo y la mitad del rango.</li>
            <li><b style={{ color: MUSCLE_STATE.low.color }}>A mejorar:</b> por debajo del mínimo.</li>
            <li><b>Sin trabajar:</b> no ha recibido trabajo en las últimas semanas.</li>
          </ul>
          <p>
            <b>Nivel</b>: cada músculo sube de nivel con el trabajo acumulado de todos tus deportes (nivel 2 a las 4 series equivalentes, nivel 3 a las 12, nivel 4 a las 24…). Su color indica la constancia: iniciación, buen nivel, avanzado y élite.
          </p>
          <p>Desde la primera sesión ya cuenta; con menos de una semana de registro la valoración es provisional.</p>
        </div>
      </Sheet>
    </div>
  );
};

const MuscleRow = ({ m, onClick }: { m: MuscleStatus; onClick: () => void }) => {
  const def = muscleById(m.id);
  const top = Object.entries(m.bySport).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0] as SportId | undefined;
  return (
    <button className="list-row" onClick={onClick}>
      <div className="grow">
        <div className="row between small">
          <span className="bold">
            {def.name}
            {m.level > 0 && <span className="tag" style={{ marginLeft: 6, height: 18, fontSize: 10.5 }}>Nv {m.level}</span>}
          </span>
          <span className="muted kbd-num">{m.score}%</span>
        </div>
        <div className="bar mt-4" style={{ height: 6 }}>
          <span style={{ width: `${m.score}%`, background: MUSCLE_STATE[m.state].color }} />
        </div>
        <div className="tiny muted mt-4">
          {fmtNumber(m.weeklyAvg, 1)} series/sem{top ? ` · sobre todo ${sportById(top).name.toLowerCase()}` : ''}
          {m.daysSince !== undefined && m.daysSince > 10 ? ` · sin trabajar hace ${m.daysSince} días` : ''}
        </div>
      </div>
      <ChevronRight size={16} className="chev" />
    </button>
  );
};

const LevelRow = ({ m, color, onClick }: { m: MuscleStatus; color: string; onClick: () => void }) => (
  <button className="list-row" onClick={onClick}>
    <div className="num center" style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: 20, background: `color-mix(in srgb, ${color} 18%, transparent)`, color, flexShrink: 0 }}>
      {m.level}
    </div>
    <div className="grow">
      <div className="row between small">
        <span className="bold">{muscleById(m.id).name}</span>
        <span className="tiny" style={{ color }}>{MUSCLE_RANK_NAMES[m.rank]}</span>
      </div>
      <div className="bar mt-4" style={{ height: 6 }}>
        <span style={{ width: `${Math.round(m.levelProgress * 100)}%`, background: color }} />
      </div>
      <div className="tiny muted mt-4">Faltan {fmtNumber(m.toNext, 1)} series eq. para el nivel {m.level + 1}</div>
    </div>
    <ChevronRight size={16} className="chev" />
  </button>
);

const MuscleSheet = ({ m, onClose, sex, onExercise }: { m: MuscleStatus | null; onClose: () => void; sex: 'male' | 'female'; onExercise: (id: string) => void }) => {
  const profile = useStore((s) => s.profile);
  if (!m) return null;
  const def = muscleById(m.id);
  const [lo, hi] = def.weeklySets;
  const sources = Object.entries(m.bySport)
    .filter(([, v]) => (v ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([sp, v]) => ({ label: sportById(sp as SportId).name, value: Math.round((v ?? 0) * 10) / 10, color: sportById(sp as SportId).color }));
  const myEquip = profile?.equipment ?? ['none'];
  const suggestions = allExercises()
    .filter((e) => e.primary.includes(m.id) && !NO_LOAD.has(e.pattern) && !profile?.dislikedExercises.includes(e.id))
    .sort((a, b) => Number(hasEquipment(b, myEquip)) - Number(hasEquipment(a, myEquip)) || a.difficulty - b.difficulty)
    .slice(0, 6);
  const advice =
    m.state === 'low'
      ? `Está por debajo de lo recomendado (${lo} series/semana). Añade 2–3 series a la semana de alguno de estos ejercicios.`
      : m.state === 'ok'
        ? `Vas bien encaminado. Para llevarlo a "Bien", acércate a ${Math.round((lo + hi) / 2)} series/semana.`
        : m.state === 'good'
          ? 'Buen volumen de trabajo. Mantén la constancia y prioriza la calidad de cada serie.'
          : 'No ha recibido trabajo en las últimas semanas. Prueba alguno de estos ejercicios.';
  return (
    <Sheet open onClose={onClose} title={def.name}>
      <div className="stack">
        <div className="row">
          <div style={{ width: 72, height: 72, borderRadius: 14, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <BodyMap sex={sex} view={def.view === 'back' ? 'back' : 'front'} fills={{ [m.id]: MUSCLE_STATE[m.state].color }} height={72} focus={m.id} />
          </div>
          <div className="grow">
            <span className="tag" style={cssVar({ c: MUSCLE_STATE[m.state].color })}>{MUSCLE_STATE[m.state].name}</span>
            <div className="num mt-8" style={{ fontSize: 28 }}>{m.score}%</div>
            <div className="tiny muted">del máximo recomendado</div>
          </div>
        </div>
        <p className="small text-2">{advice}</p>
        <div className="card tight">
          <div className="row between">
            <span className="small bold">{m.level > 0 ? `Nivel ${m.level}` : 'Aún sin nivel'}</span>
            <span className="tiny muted">{MUSCLE_RANK_NAMES[m.rank]}</span>
          </div>
          <div className="bar mt-8" style={{ height: 8 }}>
            <span style={{ width: `${Math.round(m.levelProgress * 100)}%`, background: 'var(--gold, #f5c84b)' }} />
          </div>
          <div className="tiny muted mt-4">
            {m.level > 0
              ? `${fmtNumber(m.total, 1)} series equivalentes acumuladas · faltan ${fmtNumber(m.toNext, 1)} para el nivel ${m.level + 1}`
              : 'Cualquier sesión que lo trabaje, de cualquier deporte, lo pone en nivel 1.'}
          </div>
        </div>
        <div className="grid-3">
          <div className="card tight"><div className="num" style={{ fontSize: 20 }}>{fmtNumber(m.weeklyAvg, 1)}</div><div className="tiny muted">Series/sem</div></div>
          <div className="card tight"><div className="num" style={{ fontSize: 20 }}>{fmtNumber(m.last7, 1)}</div><div className="tiny muted">Últimos 7 días</div></div>
          <div className="card tight"><div className="num" style={{ fontSize: 20 }}>{lo}–{hi}</div><div className="tiny muted">Rango/sem</div></div>
        </div>
        {sources.length > 0 && (
          <div className="card">
            <div className="tiny muted" style={{ marginBottom: 10 }}>De dónde viene el trabajo (4 semanas)</div>
            <HBarList items={sources} format={(v) => `${fmtNumber(v, 1)} series eq.`} />
          </div>
        )}
        <div className="card">
          <div className="tiny muted">Series equivalentes por semana (12 semanas)</div>
          <BarChart data={m.weekly.map((w) => ({ label: `${Number(w.from.slice(8))}/${Number(w.from.slice(5, 7))}`, value: w.sets, detail: `Semana del ${formatDate(w.from)}` }))} format={(v) => fmtNumber(v, 1)} height={120} />
        </div>
        <p className="tiny muted">
          {m.lastTrained ? `Último trabajo: ${relativeDay(m.lastTrained).toLowerCase()}.` : 'Aún sin trabajo registrado.'} Nivel de constancia: {MUSCLE_RANK_NAMES[m.rank].toLowerCase()}.
        </p>
        {suggestions.length > 0 && (
          <>
            <div className="eyebrow">{m.state === 'low' ? 'Ejercicios para mejorarlo' : 'Ejercicios para este músculo'}</div>
            <div className="list">
              {suggestions.map((e) => (
                <button key={e.id} className="list-row" onClick={() => onExercise(e.id)}>
                  <div className="grow">
                    <div className="small bold">{e.name}</div>
                    <div className="tiny muted">{e.rec.sets} × {e.rec.reps}{hasEquipment(e, myEquip) ? '' : ' · necesita material que no tienes'}</div>
                  </div>
                  <ChevronRight size={16} className="chev" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
};
