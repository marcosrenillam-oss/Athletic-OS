import { useLevels } from '@/features/muscles/useLevels';
import { TierBadge } from '@/components/TierBadge';
import { bodyOf } from '@/domain/profile';
import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Ban, ChevronRight, Heart, House, Pencil, Play, Plus, Trophy } from 'lucide-react';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { getExercise } from '@/engine/exerciseLookup';
import { homeAlternative, substitutes } from '@/engine/substitutions';
import { exerciseHistory, suggestNext } from '@/engine/progression';
import { e1rm, workingSets } from '@/engine/metrics';
import { equipmentName, goalName, muscleById, PATTERN_NAMES } from '@/data/catalog';
import { BodyMap, exerciseFills } from '@/components/BodyMap';
import { LineChart } from '@/components/Charts';
import { cssVar, SectionHead, toast, TopBar } from '@/ui/ui';
import { formatDate } from '@/utils/date';
import { fmtDuration, fmtW, weightUnit } from '@/utils/format';
import { fmtRecord } from '@/features/progress/recordFormat';
import { useStartTemplate } from './useStartPlan';

export const ExerciseDetail = () => {
  const { id = '' } = useParams();
  const ex = getExercise(id);
  const st = useStore();
  const { records } = useDerived();
  const nav = useNavigate();
  const startTpl = useStartTemplate();
  const hist = useMemo(() => exerciseHistory(st.logs, id), [st.logs, id]);
  const lvl = useLevels().exercises[id ?? ''];
  if (!ex) return <Navigate to="/train/library" replace />;

  const fav = st.favorites.includes(id);
  const disliked = st.profile?.dislikedExercises.includes(id) ?? false;
  const sex = bodyOf(st.profile);
  const { fills, opacity } = exerciseFills(ex.primary, ex.secondary);
  const showBack = [...ex.primary, ...ex.secondary].some((m) => muscleById(m).view !== 'front');
  const showFront = [...ex.primary, ...ex.secondary].some((m) => muscleById(m).view !== 'back');
  const subs = substitutes(id, { limit: 5 });
  const home = homeAlternative(id);
  const sug = suggestNext(st.logs, id, ex.rec.reps);
  const exRecords = Object.values(records.best).filter((r) => r.exerciseId === id && !r.key.endsWith(':volume'));

  const series = [...hist].reverse().slice(-12).map(({ log, entry }) => {
    const sets = workingSets(entry);
    const v = ex.metric === 'weight_reps' ? Math.max(...sets.map((s) => e1rm(s.weightKg ?? 0, s.reps ?? 0) || (s.weightKg ?? 0))) : ex.metric === 'time' ? Math.max(...sets.map((s) => s.durationSec ?? 0)) : Math.max(...sets.map((s) => s.reps ?? 0));
    return { label: formatDate(log.date).replace(' ', '/'), value: Math.round(v * 10) / 10, detail: `${formatDate(log.date, { year: true })} · ${sets.length} series` };
  });

  const Ref = ({ rid, label }: { rid?: string; label: string }) => {
    const r = rid ? getExercise(rid) : undefined;
    if (!r) return null;
    return (
      <button className="list-row" onClick={() => nav(`/train/exercise/${r.id}`)}>
        <div className="grow">
          <div className="tiny muted">{label}</div>
          <div className="bold small">{r.name}</div>
        </div>
        <ChevronRight size={16} className="chev" />
      </button>
    );
  };

  return (
    <div className="screen">
      <TopBar
        back
        title={ex.name}
        right={
          <button className="icon-btn" aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'} onClick={() => st.toggleFavorite(id)}>
            <Heart size={18} fill={fav ? 'var(--red)' : 'none'} color={fav ? 'var(--red)' : 'currentColor'} />
          </button>
        }
      />
      <div className="card" style={{ display: 'flex', justifyContent: 'center', gap: 8, background: 'radial-gradient(80% 80% at 50% 30%, color-mix(in srgb, var(--blue) 12%, var(--surface-1)), var(--surface-1))' }}>
        {showFront && <BodyMap sex={sex} view="front" fills={fills} opacity={opacity} height={showBack ? 230 : 260} />}
        {showBack && <BodyMap sex={sex} view="back" fills={fills} opacity={opacity} height={showFront ? 230 : 260} />}
      </div>
      {lvl && (
        <div className="card row mt-8" style={{ ['--gap' as string]: '12px' }}>
          <TierBadge rank={lvl.rank} sub={lvl.label.split(' ')[1]} size={50} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row between small" style={{ flexWrap: 'nowrap' }}>
              <span className="bold">Tu nivel en este ejercicio</span>
              <span className="tiny bold" style={{ color: st.settings.rankColors[lvl.rank], whiteSpace: 'nowrap' }}>{lvl.label}</span>
            </div>
            <div className="tiny text-2 mt-4">{lvl.detail}</div>
            {lvl.next && <div className="tiny mt-4" style={{ color: 'var(--accent)' }}>{lvl.next}</div>}
          </div>
        </div>
      )}
      <div className="row wrap mt-16" style={{ ['--gap' as string]: '6px' }}>
        <span className="tag" style={cssVar({ c: 'var(--blue)' })}>{PATTERN_NAMES[ex.pattern]}</span>
        <span className="tag" style={cssVar({ c: ['var(--green)', 'var(--gold)', 'var(--red)'][ex.difficulty - 1] })}>{['Fácil', 'Intermedio', 'Difícil'][ex.difficulty - 1]}</span>
        {ex.goals.slice(0, 3).map((g) => <span key={g} className="tag">{goalName(g)}</span>)}
      </div>
      <p className="text-2 mt-16">{ex.description}</p>

      <div className="grid-3 mt-16">
        {[['Series', String(ex.rec.sets)], ['Reps', ex.rec.reps], ['Descanso', `${ex.rec.restSec}s`]].map(([l, v]) => (
          <div key={l} className="card tight center">
            <div className="num" style={{ fontSize: 20 }}>{v}</div>
            <div className="tiny muted mt-4">{l}</div>
          </div>
        ))}
      </div>

      <div className="row mt-16">
        {st.active ? (
          <button className="btn primary grow" onClick={() => { st.addExercise(id); toast('Añadido a la sesión'); nav('/train/session'); }}>
            <Plus size={17} /> Añadir a la sesión
          </button>
        ) : (
          <button className="btn primary grow" onClick={() => startTpl({ routine: { id: '', name: ex.name, sport: ex.sports.includes('gym') ? 'gym' : ex.sports.includes('calisthenics') ? 'calisthenics' : 'home', exercises: [{ exerciseId: id, sets: ex.rec.sets, reps: ex.rec.reps, restSec: ex.rec.restSec }], createdAt: '' } })}>
            <Play size={17} /> Entrenar este ejercicio
          </button>
        )}
        {ex.custom && (
          <button className="btn" aria-label="Editar" onClick={() => nav(`/train/exercise/${id}/edit`)}>
            <Pencil size={17} />
          </button>
        )}
      </div>

      {hist.length > 0 && (
        <div className="section">
          <SectionHead title="Tu progresión" />
          <div className="card">
            <div className="tiny muted">{ex.metric === 'weight_reps' ? `1RM estimado (${weightUnit()}) por sesión` : ex.metric === 'time' ? 'Mejor tiempo (s)' : 'Máximo de repeticiones'}</div>
            <LineChart data={series} format={(v) => (ex.metric === 'time' ? fmtDuration(v) : ex.metric === 'weight_reps' ? fmtW(v) : String(v))} />
            <p className="small mt-8" style={{ color: 'var(--blue-2)' }}>{sug.message}</p>
          </div>
          {exRecords.length > 0 && (
            <div className="list mt-8">
              {exRecords.map((r) => (
                <div key={r.key} className="list-row">
                  <Trophy size={16} color="var(--gold)" />
                  <div className="grow small">{r.label.split(' · ')[1]}</div>
                  <div className="tiny muted">{formatDate(r.date)}</div>
                  <div className="num" style={{ fontSize: 18 }}>{fmtRecord(r.value, r.unit)}</div>
                </div>
              ))}
            </div>
          )}
          <div className="list mt-8">
            {hist.slice(0, 5).map(({ log, entry }) => (
              <button key={log.id} className="list-row" onClick={() => nav(`/train/history/${log.id}`)}>
                <div className="grow">
                  <div className="small bold">{formatDate(log.date, { weekday: true })}</div>
                  <div className="tiny muted">
                    {workingSets(entry).map((s) => (s.durationSec ? `${s.durationSec}s` : `${s.weightKg ? `${fmtW(s.weightKg)} × ` : ''}${s.reps}`)).join(' · ')}
                  </div>
                </div>
                <ChevronRight size={16} className="chev" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="section">
        <SectionHead title="Técnica" />
        <ol className="card stack" style={{ margin: 0, paddingLeft: 34, ['--gap' as string]: '8px' }}>
          {ex.technique.map((t, i) => <li key={i} className="small">{t}</li>)}
        </ol>
      </div>

      <div className="section grid-2">
        <div className="card">
          <div className="eyebrow">Principales</div>
          <p className="small bold mt-4">{ex.primary.map((m) => muscleById(m).name).join(', ')}</p>
          {ex.secondary.length > 0 && (
            <>
              <div className="eyebrow mt-8">Secundarios</div>
              <p className="small text-2 mt-4">{ex.secondary.map((m) => muscleById(m).name).join(', ')}</p>
            </>
          )}
        </div>
        <div className="card">
          <div className="eyebrow">Material</div>
          <p className="small bold mt-4">{ex.equipment.map(equipmentName).join(', ')}</p>
        </div>
      </div>

      {ex.mistakes.length > 0 && (
        <div className="section">
          <SectionHead title="Errores habituales" />
          <div className="card stack" style={{ ['--gap' as string]: '8px' }}>
            {ex.mistakes.map((m, i) => <div key={i} className="small row" style={{ alignItems: 'flex-start' }}><Ban size={15} color="var(--red)" style={{ flexShrink: 0, marginTop: 2 }} /> {m}</div>)}
          </div>
        </div>
      )}

      {(ex.easier || ex.harder || home) && (
        <div className="section">
          <SectionHead title="Variantes" />
          <div className="list">
            <Ref rid={ex.easier} label="Más fácil" />
            <Ref rid={ex.harder} label="Más difícil" />
            {home && (
              <button className="list-row" onClick={() => nav(`/train/exercise/${home.id}`)}>
                <House size={16} color="var(--cyan)" />
                <div className="grow"><div className="tiny muted">Alternativa en casa</div><div className="bold small">{home.name}</div></div>
                <ChevronRight size={16} className="chev" />
              </button>
            )}
          </div>
        </div>
      )}

      {subs.length > 0 && (
        <div className="section">
          <SectionHead title="Sustituciones" />
          <div className="list">
            {subs.map((s) => (
              <button key={s.id} className="list-row" onClick={() => nav(`/train/exercise/${s.id}`)}>
                <div className="grow">
                  <div className="bold small">{s.name}</div>
                  <div className="tiny muted">{s.equipment.map(equipmentName).join(', ')}</div>
                </div>
                <ChevronRight size={16} className="chev" />
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        className="btn ghost block section"
        style={{ color: disliked ? 'var(--blue-2)' : 'var(--muted)' }}
        onClick={() => {
          if (!st.profile) return;
          st.updateProfile({ dislikedExercises: disliked ? st.profile.dislikedExercises.filter((x) => x !== id) : [...st.profile.dislikedExercises, id] });
          toast(disliked ? 'El coach volverá a proponerlo' : 'El coach no volverá a proponerlo');
        }}
      >
        <Ban size={16} /> {disliked ? 'Volver a permitir en el coach' : 'No me gusta: no proponer en el coach'}
      </button>
    </div>
  );
};
