import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Info } from 'lucide-react';
import type { MuscleId, MuscleRankId } from '@/domain/types';
import { useStore } from '@/store/store';
import { balance, computeMuscleStatus } from '@/engine/muscles';
import { allExercises } from '@/engine/exerciseLookup';
import { muscleById, MUSCLE_RANK_NAMES } from '@/data/catalog';
import { BodyMap } from '@/components/BodyMap';
import { BarChart } from '@/components/Charts';
import { cssVar, Segmented, SectionHead, Sheet, TopBar } from '@/ui/ui';
import { formatDate, relativeDay } from '@/utils/date';
import { fmtNumber } from '@/utils/format';

const RANK_ORDER: MuscleRankId[] = ['none', 'beginner', 'good', 'advanced', 'elite'];

export const BodyScreen = () => {
  const logs = useStore((s) => s.logs);
  const profile = useStore((s) => s.profile)!;
  const colors = useStore((s) => s.settings.rankColors);
  const nav = useNavigate();
  const [sex, setSex] = useState<'female' | 'male'>(profile.avatar.body);
  const [mode, setMode] = useState<'rank' | 'week'>('rank');
  const [sel, setSel] = useState<MuscleId | null>(null);
  const [help, setHelp] = useState(false);
  const [detail, setDetail] = useState(false);
  const status = useMemo(() => computeMuscleStatus(logs), [logs]);
  const focus = sel ?? (Object.values(status).sort((a, b) => RANK_ORDER.indexOf(b.rank) - RANK_ORDER.indexOf(a.rank) || b.weeklyAvg - a.weeklyAvg)[0]?.id ?? 'chest');
  const bal = balance(status);

  const maxLast7 = Math.max(1, ...Object.values(status).map((s) => s.last7));
  const fills: Partial<Record<MuscleId, string>> = {};
  const opacity: Partial<Record<MuscleId, number>> = {};
  for (const s of Object.values(status)) {
    if (mode === 'rank') fills[s.id] = colors[s.rank];
    else {
      fills[s.id] = s.last7 ? 'var(--blue)' : colors.none;
      opacity[s.id] = s.last7 ? 0.3 + 0.7 * (s.last7 / maxLast7) : 1;
    }
  }
  const s = sel ? status[sel] : null;
  const def = sel ? muscleById(sel) : null;
  const related = sel ? allExercises().filter((e) => e.primary.includes(sel)).slice(0, 8) : [];

  const ratio = (a: number, b: number) => (a + b === 0 ? null : a / (a + b));
  const balances: [string, string, string, number | null][] = [
    ['Empuje', 'Tirón', 'Equilibrio empuje / tirón', ratio(bal.push, bal.pull)],
    ['Cuádriceps', 'Cadena posterior', 'Anterior / posterior de pierna', ratio(bal.anterior, bal.posterior)],
    ['Tren superior', 'Tren inferior', 'Superior / inferior', ratio(bal.upper, bal.lower)],
  ];

  return (
    <div className="screen">
      <TopBar back title="Anatomía" right={<button className="icon-btn" aria-label="Cómo se calcula" onClick={() => setHelp(true)}><Info size={18} /></button>} />
      <div className="row">
        <div className="grow"><Segmented value={mode} onChange={setMode} options={[{ id: 'rank', label: 'Nivel registrado' }, { id: 'week', label: 'Últimos 7 días' }]} /></div>
      </div>
      <div className="card mt-16" style={{ background: 'radial-gradient(70% 60% at 50% 35%, color-mix(in srgb, var(--blue) 10%, var(--surface-1)), var(--surface-1))' }}>
        <div className="row" style={{ justifyContent: 'center', ['--gap' as string]: '4px' }}>
          <div className="center"><BodyMap sex={sex} view="front" fills={fills} opacity={opacity} selected={sel} onSelect={setSel} height={330} /><div className="tiny muted">Frontal</div></div>
          <div className="center"><BodyMap sex={sex} view="back" fills={fills} opacity={opacity} selected={sel} onSelect={setSel} height={330} /><div className="tiny muted">Trasera</div></div>
        </div>
        <div className="row mt-8" style={{ justifyContent: 'center' }}>
          <Segmented value={sex} onChange={setSex} options={[{ id: 'female', label: 'Femenina' }, { id: 'male', label: 'Masculina' }]} />
        </div>
      </div>
      {mode === 'rank' ? (
        <div className="row wrap mt-16" style={{ ['--gap' as string]: '10px', justifyContent: 'center' }}>
          {RANK_ORDER.map((r) => <span key={r} className="row tiny" style={{ ['--gap' as string]: '5px' }}><span className="dot" style={{ background: colors[r], width: 10, height: 10 }} /> {MUSCLE_RANK_NAMES[r]}</span>)}
        </div>
      ) : (
        <p className="tiny muted center mt-16">Más intenso = más series efectivas en los últimos 7 días (máx. {fmtNumber(maxLast7, 1)}).</p>
      )}
      {(() => {
        const f = status[focus];
        const [lo, hi] = muscleById(focus).weeklySets;
        return (
          <button className="card tap row mt-16" onClick={() => { setSel(focus); setDetail(true); }}>
            <div style={{ width: 64, height: 64, overflow: 'hidden', borderRadius: 12, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <BodyMap sex={sex} view={muscleById(focus).view === 'back' ? 'back' : 'front'} fills={{ [focus]: colors[f.rank] }} height={64} focus={focus} />
            </div>
            <div className="grow">
              <div className="h3" style={{ fontSize: 18 }}>{muscleById(focus).name}</div>
              <div className="small muted">Nivel: {MUSCLE_RANK_NAMES[f.rank]} · {fmtNumber(f.weeklyAvg, 1)} series/sem</div>
              <div className="bar mt-8"><span style={{ width: `${Math.min(1, f.weeklyAvg / hi) * 100}%`, background: colors[f.rank] }} /></div>
              <div className="tiny muted mt-4">Rango recomendado {lo}–{hi} series/semana</div>
            </div>
            <ChevronRight size={18} className="muted" />
          </button>
        );
      })()}
      <p className="tiny muted center mt-8">Toca un músculo en el mapa para cambiar la ficha.</p>

      <div className="section">
        <SectionHead title="Equilibrio (series/semana, 4 semanas)" />
        <div className="card stack">
          {balances.map(([a, b, title, r]) => (
            <div key={title}>
              <div className="row between tiny muted"><span>{a}</span><span className="bold text-2">{title}</span><span>{b}</span></div>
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
          <p className="tiny muted">La línea central marca el reparto 50/50. Desequilibrios grandes y sostenidos pueden indicar que conviene compensar.</p>
        </div>
      </div>

      <div className="section">
        <SectionHead title="Todos los músculos" />
        <div className="list">
          {Object.values(status).sort((a, b) => RANK_ORDER.indexOf(b.rank) - RANK_ORDER.indexOf(a.rank) || b.weeklyAvg - a.weeklyAvg).map((m) => (
            <button key={m.id} className="list-row" onClick={() => { setSel(m.id); setDetail(true); }}>
              <span className="dot" style={{ background: colors[m.rank], width: 12, height: 12 }} />
              <div className="grow"><div className="small bold">{muscleById(m.id).name}</div><div className="tiny muted">{MUSCLE_RANK_NAMES[m.rank]} · {fmtNumber(m.weeklyAvg, 1)} series/sem</div></div>
              <ChevronRight size={16} className="chev" />
            </button>
          ))}
        </div>
      </div>

      <Sheet open={detail && !!sel} onClose={() => setDetail(false)} title={def?.name}>
        {s && def && (
          <div className="stack">
            <div className="row">
              <span className="tag" style={cssVar({ c: colors[s.rank] })}>{MUSCLE_RANK_NAMES[s.rank]}</span>
              <span className="tag">{def.group}</span>
            </div>
            <div className="grid-3">
              <div className="card tight"><div className="num" style={{ fontSize: 22 }}>{fmtNumber(s.weeklyAvg, 1)}</div><div className="tiny muted">Series/sem (media 4 sem)</div></div>
              <div className="card tight"><div className="num" style={{ fontSize: 22 }}>{fmtNumber(s.last7, 1)}</div><div className="tiny muted">Últimos 7 días</div></div>
              <div className="card tight"><div className="num" style={{ fontSize: 22 }}>{fmtNumber(s.total, 0)}</div><div className="tiny muted">Series totales</div></div>
            </div>
            <p className="small text-2">Rango orientativo: <b>{def.weeklySets[0]}–{def.weeklySets[1]} series efectivas por semana</b>. {s.lastTrained ? `Último trabajo: ${relativeDay(s.lastTrained).toLowerCase()}.` : 'Aún sin trabajo registrado.'} {s.weeksTrained > 0 && `Trabajado en ${s.weeksTrained} semanas distintas.`}</p>
            <div className="card">
              <div className="tiny muted">Series por semana (12 semanas)</div>
              <BarChart data={s.weekly.map((w) => ({ label: `${Number(w.from.slice(8))}/${Number(w.from.slice(5, 7))}`, value: w.sets, detail: `Semana del ${formatDate(w.from)}` }))} format={(v) => fmtNumber(v, 1)} height={120} />
            </div>
            {related.length > 0 && (
              <>
                <div className="eyebrow">Ejercicios asociados</div>
                <div className="list">
                  {related.map((e) => (
                    <button key={e.id} className="list-row" onClick={() => nav(`/train/exercise/${e.id}`)}>
                      <span className="grow small bold">{e.name}</span>
                      <ChevronRight size={16} className="chev" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={help} onClose={() => setHelp(false)} title="Cómo se calcula">
        <div className="stack small text-2">
          <p>El mapa muestra el <b>nivel de trabajo registrado</b> de cada músculo a partir de tus series. No es un escáner corporal ni una valoración física.</p>
          <p>Cada serie efectiva cuenta 1 para los músculos principales del ejercicio y 0,5 para los secundarios. Las de calentamiento no cuentan.</p>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            <li><b>Sin datos suficientes:</b> menos de 4 semanas de historial o menos de 4 series en las últimas 4 semanas.</li>
            <li><b>Iniciación:</b> media semanal por debajo del rango recomendado.</li>
            <li><b>Buen nivel:</b> dentro del rango recomendado.</li>
            <li><b>Avanzado:</b> ≥ 70 % del máximo del rango y trabajado al menos 8 semanas.</li>
            <li><b>Élite:</b> ≥ 90 % del máximo y en rango en 12 de las últimas 15 semanas.</li>
          </ul>
          <p>Los colores se pueden cambiar en Perfil → Ajustes.</p>
        </div>
      </Sheet>
    </div>
  );
};
