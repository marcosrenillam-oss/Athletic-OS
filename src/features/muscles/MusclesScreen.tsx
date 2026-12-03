import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle, Camera, CheckCircle2, ChevronRight, CircleDashed, Dumbbell, Info, MinusCircle, ScanLine, Target, TrendingUp } from 'lucide-react';
import type { MovementPattern, MuscleId, MuscleRankId, SportId } from '@/domain/types';
import { bodyOf } from '@/domain/profile';
import { useStore } from '@/store/store';
import { balance, computeMuscleStatus, MUSCLE_STATE, type MuscleState, type MuscleStatus } from '@/engine/muscles';
import { weakPoints, type Evidence, type MuscleLevel } from '@/engine/levels';
import { TEST_EXERCISE, TIERS } from '@/engine/standards';
import { allExercises, getExercise } from '@/engine/exerciseLookup';
import { hasEquipment } from '@/engine/substitutions';
import { BODY_TYPES } from '@/data/bodyTypes';
import { muscleById, MUSCLE_RANK_NAMES, sportById } from '@/data/catalog';
import { BodyMap } from '@/components/BodyMap';
import { TierBadge } from '@/components/TierBadge';
import { BarChart, HBarList } from '@/components/Charts';
import { cssVar, Segmented, SectionHead, Sheet } from '@/ui/ui';
import { formatDate, relativeDay } from '@/utils/date';
import { fmtNumber, fmtW } from '@/utils/format';
import { useLevels } from './useLevels';
import { generateOptions } from '@/engine/generator';
import { requestFromProfile } from '@/engine/planner';
import { useCoach } from '@/features/coach/coachState';
import { Zap } from 'lucide-react';
import type { UserProfile } from '@/domain/types';

/** Abre el coach con una sesión centrada en unos músculos concretos. */
const useTrainMuscles = () => {
  const coach = useCoach();
  const nav = useNavigate();
  return (profile: UserProfile, target: MuscleId[]) => {
    const req = requestFromProfile(profile, { target, focus: 'full', seed: Date.now() % 1000 });
    coach.set({ request: req, options: generateOptions(req) });
    nav('/coach/result');
  };
};

type Mode = 'level' | 'volume' | 'week';
const STATE_ORDER: MuscleState[] = ['good', 'ok', 'low', 'none'];
const STATE_ICON = { good: CheckCircle2, ok: MinusCircle, low: AlertTriangle, none: CircleDashed };
const NO_LOAD = new Set<MovementPattern>(['mobility', 'stretch', 'cardio', 'sprint', 'agility']);
const RANKS: MuscleRankId[] = ['none', ...TIERS.map((t) => t.id)];
const KIND_ICON = { strength: Dumbbell, endurance: Activity, photo: ScanLine };
const KIND_NAME = { strength: 'Fuerza', endurance: 'Resistencia', photo: 'Foto' };

export const MusclesScreen = () => {
  const logs = useStore((s) => s.logs);
  const profile = useStore((s) => s.profile)!;
  const scans = useStore((s) => s.bodyScans);
  const colors = useStore((s) => s.settings.rankColors);
  const nav = useNavigate();
  const sex = bodyOf(profile);
  const [mode, setMode] = useState<Mode>('level');
  const [sel, setSel] = useState<MuscleId | null>(null);
  const [detail, setDetail] = useState(false);
  const [help, setHelp] = useState(false);
  const levels = useLevels();
  const trainMuscles = useTrainMuscles();
  const status = useMemo(() => computeMuscleStatus(logs), [logs]);
  const wp = weakPoints(levels);
  const lastScan = scans[scans.length - 1];
  const list = Object.values(status);
  const groups = STATE_ORDER.map((st) => ({ st, items: list.filter((m) => m.state === st).sort((a, b) => b.score - a.score) }));
  const ranked = Object.values(levels.muscles).filter((m) => m.score !== null).sort((a, b) => b.score! - a.score!);

  const maxLast7 = Math.max(1, ...list.map((s) => s.last7));
  const fills: Partial<Record<MuscleId, string>> = {};
  const opacity: Partial<Record<MuscleId, number>> = {};
  for (const s of list) {
    if (mode === 'level') fills[s.id] = colors[levels.muscles[s.id].rank];
    else if (mode === 'volume') fills[s.id] = MUSCLE_STATE[s.state].color;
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
          <div className="small muted mt-4">Tu nivel medido con lo que rindes en cada deporte</div>
        </div>
        <button className="icon-btn" aria-label="Cómo se mide" onClick={() => setHelp(true)}>
          <Info size={18} />
        </button>
      </div>

      {/* Nivel físico global */}
      <div className="card row" style={{ background: 'var(--hero)', ['--gap' as string]: '14px' }}>
        <TierBadge rank={levels.overall?.rank ?? 'none'} sub={levels.overall?.label.split(' ')[1]} size={74} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="eyebrow">Nivel físico</div>
          <div className="display" style={{ fontSize: 28, lineHeight: 1.05, color: levels.overall ? colors[levels.overall.rank] : undefined }}>
            {levels.overall?.label ?? 'Sin medir'}
          </div>
          <div className="tiny muted mt-4">
            {levels.overall ? `${levels.overall.measured} de 18 músculos medidos` : 'Registra una serie de fuerza, una salida de running o haz el análisis por foto.'}
          </div>
          {levels.bodyweightEstimated && (
            <button className="tiny" style={{ color: 'var(--accent)', marginTop: 4 }} onClick={() => nav('/profile/edit')}>
              Añade tu peso para medir bien la fuerza ›
            </button>
          )}
        </div>
      </div>

      {/* Análisis por foto */}
      <button className="card tap row mt-8" onClick={() => nav('/muscles/scan')}>
        {lastScan?.thumb ? (
          <img src={lastScan.thumb} alt="" style={{ width: 44, height: 58, objectFit: 'cover', borderRadius: 10 }} />
        ) : (
          <div style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'color-mix(in srgb, var(--accent) 16%, transparent)', color: 'var(--accent)', flexShrink: 0 }}>
            <Camera size={22} />
          </div>
        )}
        <div className="grow">
          <div className="small bold">{lastScan ? `Análisis por foto · ${BODY_TYPES[lastScan.sex][lastScan.bodyType].name}` : 'Analiza tu físico con una foto'}</div>
          <div className="tiny muted">{lastScan ? `Último: ${relativeDay(lastScan.date).toLowerCase()} · toca para repetir y comparar` : 'Tipo de cuerpo, nivel por zonas y qué mejorar. Se analiza en tu móvil.'}</div>
        </div>
        <ChevronRight size={16} className="chev" />
      </button>

      <div className="mt-16">
        <Segmented value={mode} onChange={setMode} options={[{ id: 'level', label: 'Nivel' }, { id: 'volume', label: 'Volumen' }, { id: 'week', label: '7 días' }]} />
      </div>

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
          {mode === 'level' &&
            RANKS.map((r) => (
              <span key={r} className="row tiny" style={{ ['--gap' as string]: '5px' }}>
                <span className="dot" style={{ background: colors[r], width: 10, height: 10 }} /> {MUSCLE_RANK_NAMES[r]}
              </span>
            ))}
          {mode === 'volume' &&
            STATE_ORDER.map((st) => (
              <span key={st} className="row tiny" style={{ ['--gap' as string]: '5px' }}>
                <span className="dot" style={{ background: MUSCLE_STATE[st].color, width: 10, height: 10 }} /> {MUSCLE_STATE[st].name}
              </span>
            ))}
          {mode === 'week' && <span className="tiny muted">Más intenso = más trabajo en los últimos 7 días</span>}
        </div>
      </div>
      <p className="tiny muted center mt-8">Toca un músculo para ver cómo se ha medido.</p>

      {mode === 'level' ? (
        <>
          {wp.strong.length > 0 && (
            <div className="section">
              <SectionHead title="Tus puntos fuertes" />
              <div className="list">
                {wp.strong.slice(0, 3).map((m) => (
                  <LevelRow key={m.id} m={m} onClick={() => open(m.id)} />
                ))}
              </div>
            </div>
          )}
          {(wp.weak.length > 0 || lastScan) && (
            <div className="section">
              <SectionHead title="Qué mejorar" />
              {wp.weak.length > 0 && (
                <div className="list">
                  {wp.weak.slice(0, 4).map((m) => (
                    <LevelRow key={m.id} m={m} onClick={() => open(m.id)} showNext />
                  ))}
                </div>
              )}
              {(() => {
                const target = [...new Set([...wp.weak.slice(0, 3).map((m) => m.id), ...(lastScan ? BODY_TYPES[lastScan.sex][lastScan.bodyType].priorities : [])])].slice(0, 4);
                return target.length ? (
                  <button className="btn primary block mt-8" onClick={() => trainMuscles(profile, target)}>
                    <Zap size={16} /> Entrenar mis puntos débiles
                  </button>
                ) : null;
              })()}
              {lastScan && (
                <div className="card tight mt-8 small text-2 row" style={{ alignItems: 'flex-start' }}>
                  <Target size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Por tu tipo de cuerpo ({BODY_TYPES[lastScan.sex][lastScan.bodyType].name.toLowerCase()}) conviene priorizar:{' '}
                    {BODY_TYPES[lastScan.sex][lastScan.bodyType].priorities.map((p) => muscleById(p).name.toLowerCase()).join(', ')}.
                  </span>
                </div>
              )}
            </div>
          )}
          {ranked.length > 0 && (
            <div className="section">
              <SectionHead title="Todos los músculos" />
              <div className="list">
                {ranked.map((m) => (
                  <LevelRow key={m.id} m={m} onClick={() => open(m.id)} />
                ))}
              </div>
            </div>
          )}
          {wp.unmeasured.length > 0 && (
            <div className="section">
              <SectionHead title="Sin medir todavía" />
              <p className="tiny muted" style={{ marginTop: -6, marginBottom: 10 }}>Haz una serie de estos ejercicios (o el análisis por foto) y se les asignará nivel.</p>
              <div className="list">
                {wp.unmeasured.map((m) => {
                  const test = getExercise(profile.place === 'gym' ? TEST_EXERCISE[m.id].gym : TEST_EXERCISE[m.id].home);
                  return (
                    <button key={m.id} className="list-row" onClick={() => open(m.id)}>
                      <TierBadge rank="none" size={30} />
                      <div className="grow">
                        <div className="small bold">{muscleById(m.id).name}</div>
                        <div className="tiny muted">Para medirlo: {test?.name.toLowerCase()}</div>
                      </div>
                      <ChevronRight size={16} className="chev" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {groups
            .filter((g) => g.items.length)
            .map((g) => {
              const Icon = STATE_ICON[g.st];
              return (
                <div key={g.st} className="section">
                  <div className="section-head">
                    <h2 className="h3 row" style={{ ['--gap' as string]: '8px' }}>
                      <Icon size={18} color={MUSCLE_STATE[g.st].color} /> {g.st === 'good' ? 'Volumen bien' : g.st === 'ok' ? 'Volumen regular' : g.st === 'low' ? 'Volumen bajo' : 'Sin trabajar últimamente'}
                    </h2>
                    <span className="tiny muted">{g.items.length}</span>
                  </div>
                  <div className="list">
                    {g.items.map((m) => (
                      <VolumeRow key={m.id} m={m} onClick={() => open(m.id)} />
                    ))}
                  </div>
                </div>
              );
            })}
          <div className="section">
            <SectionHead title="Equilibrio de volumen" />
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
            </div>
          </div>
        </>
      )}

      <MuscleSheet level={detail && sel ? levels.muscles[sel] : null} vol={sel ? status[sel] : null} onClose={() => setDetail(false)} sex={sex} onExercise={(id) => nav(`/train/exercise/${id}`)} bodyweight={levels.bodyweightKg} onTrain={(m) => trainMuscles(profile, [m])} />

      <Sheet open={help} onClose={() => setHelp(false)} title="Cómo se mide tu nivel">
        <div className="stack small text-2">
          <p>
            El nivel de cada músculo sale de <b>lo que rindes</b>, comparado con tablas de referencia por sexo. No cuenta cuántas veces entrenas, sino cómo de bien lo haces.
          </p>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            <li><b>Fuerza:</b> tu mejor 1RM estimado de cada ejercicio dividido por tu peso corporal (levantar 79 kg no es lo mismo pesando 60 que 100 kg). En ejercicios con tu peso cuentan las repeticiones seguidas, y el lastre suma.</li>
            <li><b>Running:</b> tu mejor salida se convierte en un 5 km equivalente: correr a 4:00/km no es lo mismo que a 6:00/km.</li>
            <li><b>Natación:</b> 400 m de crol equivalentes según tu ritmo por 100 m (la braza y otros estilos se ajustan).</li>
            <li><b>Ciclismo:</b> velocidad media en salidas de 20 min o más, ajustada por desnivel y montaña.</li>
            <li><b>Fútbol:</b> minutos de juego por semana (como no mide rendimiento, su tope es Avanzado).</li>
            <li><b>Foto:</b> proporciones de tu silueta frente a medidas de referencia de tu sexo y tipo de cuerpo.</li>
          </ul>
          <p>Cada músculo toma su mejor medición. Las marcas de hace más de 3 meses pierden valor poco a poco, así que hay que mantenerlas.</p>
          <p>Niveles: {TIERS.map((t) => t.name).join(' → ')}. Cada uno tiene tres grados (I, II y III).</p>
          <p>La pestaña <b>Volumen</b> muestra otra cosa: si el trabajo semanal de cada músculo está dentro de lo recomendado.</p>
        </div>
      </Sheet>
    </div>
  );
};

const LevelRow = ({ m, onClick, showNext }: { m: MuscleLevel; onClick: () => void; showNext?: boolean }) => {
  const colors = useStore((s) => s.settings.rankColors);
  const c = colors[m.rank];
  const Icon = m.best ? KIND_ICON[m.best.kind] : null;
  return (
    <button className="list-row" onClick={onClick}>
      <TierBadge rank={m.rank} sub={m.label.split(' ')[1]} size={38} />
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row between small">
          <span className="bold ellipsis">{muscleById(m.id).name}</span>
          <span className="tiny bold" style={{ color: c, whiteSpace: 'nowrap' }}>{m.label}</span>
        </div>
        <div className="bar mt-4" style={{ height: 5 }}>
          <span style={{ width: `${Math.round(m.progress * 100)}%`, background: c }} />
        </div>
        <div className="tiny muted mt-4 row" style={{ ['--gap' as string]: '4px', flexWrap: 'nowrap', minWidth: 0 }}>
          {Icon && <Icon size={12} style={{ flexShrink: 0 }} />}
          <span className="ellipsis">{showNext && m.best?.next ? m.best.next : m.best?.source ?? ''}</span>
        </div>
      </div>
      <ChevronRight size={16} className="chev" />
    </button>
  );
};

const VolumeRow = ({ m, onClick }: { m: MuscleStatus; onClick: () => void }) => {
  const top = Object.entries(m.bySport).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0] as SportId | undefined;
  return (
    <button className="list-row" onClick={onClick}>
      <div className="grow">
        <div className="row between small">
          <span className="bold">{muscleById(m.id).name}</span>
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

const EvidenceCard = ({ e }: { e: Evidence }) => {
  const colors = useStore((s) => s.settings.rankColors);
  const Icon = KIND_ICON[e.kind];
  const t = TIERS[Math.min(5, Math.floor(e.score))];
  return (
    <div className="card tight">
      <div className="row between" style={{ flexWrap: 'nowrap' }}>
        <span className="row small bold" style={{ ['--gap' as string]: '6px', minWidth: 0 }}>
          <Icon size={15} style={{ flexShrink: 0 }} /> <span className="ellipsis">{KIND_NAME[e.kind]} · {e.source}</span>
        </span>
        <span className="tiny bold" style={{ color: colors[t.id], whiteSpace: 'nowrap' }}>{t.name}</span>
      </div>
      <div className="tiny text-2 mt-4">
        {e.detail}
        {e.date ? ` · ${formatDate(e.date)}` : ''}
      </div>
      {e.next && (
        <div className="tiny mt-4 row" style={{ ['--gap' as string]: '4px', color: 'var(--accent)', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
          <TrendingUp size={12} style={{ flexShrink: 0, marginTop: 2 }} /> <span>{e.next}</span>
        </div>
      )}
    </div>
  );
};

const MuscleSheet = ({ level, vol, onClose, sex, onExercise, bodyweight, onTrain }: { level: MuscleLevel | null; vol: MuscleStatus | null; onClose: () => void; sex: 'male' | 'female'; onExercise: (id: string) => void; bodyweight: number; onTrain: (m: MuscleId) => void }) => {
  const profile = useStore((s) => s.profile);
  const colors = useStore((s) => s.settings.rankColors);
  if (!level || !vol) return null;
  const def = muscleById(level.id);
  const [lo, hi] = def.weeklySets;
  const sources = Object.entries(vol.bySport)
    .filter(([, v]) => (v ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([sp, v]) => ({ label: sportById(sp as SportId).name, value: Math.round((v ?? 0) * 10) / 10, color: sportById(sp as SportId).color }));
  const myEquip = profile?.equipment ?? ['none'];
  const test = getExercise(profile?.place === 'gym' ? TEST_EXERCISE[level.id].gym : TEST_EXERCISE[level.id].home);
  const suggestions = allExercises()
    .filter((e) => e.primary.includes(level.id) && !NO_LOAD.has(e.pattern) && !profile?.dislikedExercises.includes(e.id))
    .sort((a, b) => Number(hasEquipment(b, myEquip)) - Number(hasEquipment(a, myEquip)) || a.difficulty - b.difficulty)
    .slice(0, 5);
  const evs = ([level.strength, level.endurance, level.photo].filter(Boolean) as Evidence[]).sort((a, b) => b.score - a.score);
  return (
    <Sheet open onClose={onClose} title={def.name}>
      <div className="stack">
        <div className="row" style={{ ['--gap' as string]: '14px', flexWrap: 'nowrap' }}>
          <TierBadge rank={level.rank} sub={level.label.split(' ')[1]} size={76} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="display" style={{ fontSize: 26, color: colors[level.rank] }}>{level.label}</div>
            {level.score !== null ? (
              <>
                <div className="bar mt-8" style={{ height: 7 }}>
                  <span style={{ width: `${Math.round(level.progress * 100)}%`, background: colors[level.rank] }} />
                </div>
                <div className="tiny muted mt-4">{Math.round(level.progress * 100)} % hacia el siguiente nivel</div>
              </>
            ) : (
              <div className="tiny muted mt-4">Todavía no hay ninguna medición de este músculo.</div>
            )}
          </div>
          <div style={{ width: 60, height: 60, borderRadius: 14, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <BodyMap sex={sex} view={def.view === 'back' ? 'back' : 'front'} fills={{ [level.id]: colors[level.rank] }} height={60} focus={level.id} />
          </div>
        </div>

        {evs.length > 0 ? (
          <>
            <div className="eyebrow">Cómo se ha medido</div>
            {evs.map((e) => (
              <EvidenceCard key={e.kind} e={e} />
            ))}
            {level.strength && <p className="tiny muted">Peso corporal usado: {fmtW(bodyweight)}. En mancuernas cuenta el peso de cada una.</p>}
          </>
        ) : (
          test && (
            <button className="card tap row" onClick={() => onExercise(test.id)}>
              <Target size={18} color="var(--accent)" />
              <div className="grow">
                <div className="small bold">Mídelo con: {test.name}</div>
                <div className="tiny muted">Registra una serie con tu peso máximo para 5–10 repeticiones (o tus repeticiones máximas).</div>
              </div>
              <ChevronRight size={16} className="chev" />
            </button>
          )
        )}

        <button className="btn primary block" onClick={() => onTrain(level.id)}>
          <Zap size={16} /> Entrenar {def.name.toLowerCase()} hoy
        </button>

        <div className="eyebrow">Volumen semanal</div>
        <div className="grid-3">
          <div className="card tight"><div className="num" style={{ fontSize: 20 }}>{fmtNumber(vol.weeklyAvg, 1)}</div><div className="tiny muted">Series/sem</div></div>
          <div className="card tight"><div className="num" style={{ fontSize: 20 }}>{fmtNumber(vol.last7, 1)}</div><div className="tiny muted">Últimos 7 días</div></div>
          <div className="card tight"><div className="num" style={{ fontSize: 20 }}>{lo}–{hi}</div><div className="tiny muted">Recomendado</div></div>
        </div>
        <div>
          <span className="tag" style={cssVar({ c: MUSCLE_STATE[vol.state].color })}>Volumen: {MUSCLE_STATE[vol.state].name}</span>
        </div>
        {sources.length > 0 && (
          <div className="card">
            <div className="tiny muted" style={{ marginBottom: 10 }}>De dónde viene el trabajo (4 semanas)</div>
            <HBarList items={sources} format={(v) => `${fmtNumber(v, 1)} series eq.`} />
          </div>
        )}
        <div className="card">
          <div className="tiny muted">Series equivalentes por semana (12 semanas)</div>
          <BarChart data={vol.weekly.map((w) => ({ label: `${Number(w.from.slice(8))}/${Number(w.from.slice(5, 7))}`, value: w.sets, detail: `Semana del ${formatDate(w.from)}` }))} format={(v) => fmtNumber(v, 1)} height={110} />
        </div>
        {suggestions.length > 0 && (
          <>
            <div className="eyebrow">Ejercicios para subir de nivel</div>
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
