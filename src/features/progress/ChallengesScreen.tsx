import { CheckCircle2, Flag, Trophy, X } from 'lucide-react';
import { useStore } from '@/store/store';
import { CHALLENGES, challengeById } from '@/data/challenges';
import { challengeProgress } from '@/engine/challenges';
import { sportById } from '@/data/catalog';
import { SportBadge } from '@/components/SportIcon';
import { Bar, confirmAction, cssVar, SectionHead, toast, TopBar } from '@/ui/ui';
import { formatDate } from '@/utils/date';
import { fmtNumber, fmtVolume } from '@/utils/format';
import type { ChallengeDef } from '@/data/challenges';

export const fmtChallenge = (def: ChallengeDef, v: number) =>
  def.metric === 'volume' ? fmtVolume(v) : def.metric === 'swim_m' ? `${fmtNumber(v)} m` : def.metric.endsWith('_km') ? `${fmtNumber(v, 1)} km` : def.metric.endsWith('min') || def.metric === 'minutes' ? `${fmtNumber(v)} min` : fmtNumber(v);

export const ChallengesScreen = () => {
  const st = useStore();
  const joined = st.challenges.map((c) => ({ ...c, def: challengeById(c.id)!, pr: challengeProgress(challengeById(c.id)!, c.joinedAt, st.logs) })).filter((c) => c.def);
  const active = joined.filter((c) => c.pr.status === 'active');
  const done = joined.filter((c) => c.pr.status !== 'active').sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
  const available = CHALLENGES.filter((c) => !active.some((a) => a.id === c.id));
  return (
    <div className="screen">
      <TopBar back title="Retos" />
      <p className="small text-2" style={{ marginBottom: 14 }}>Retos personales con plazo. Cuentan los entrenamientos válidos que registres desde que te unes. Los retos con amigos y las clasificaciones llegarán con la sincronización.</p>

      {active.length > 0 && (
        <div className="stack" style={{ ['--gap' as string]: '10px' }}>
          <SectionHead title="En curso" />
          {active.map((c) => (
            <div key={c.id + c.joinedAt} className="card">
              <div className="row">
                {c.def.sport ? <SportBadge sport={c.def.sport} /> : <div className="ico" style={cssVar({ c: 'var(--accent)' })}><Flag size={18} /></div>}
                <div className="grow">
                  <div className="bold">{c.def.name}</div>
                  <div className="tiny muted">{c.def.description} · quedan {c.pr.daysLeft} {c.pr.daysLeft === 1 ? 'día' : 'días'}</div>
                </div>
                <button className="icon-btn sm plain" aria-label="Abandonar reto" onClick={async () => { if (await confirmAction('¿Abandonar el reto?', { danger: true, ok: 'Abandonar' })) st.leaveChallenge(c.id, c.joinedAt); }}><X size={16} /></button>
              </div>
              <div className="row between small mt-16"><span className="bold">{fmtChallenge(c.def, c.pr.current)}</span><span className="muted">de {fmtChallenge(c.def, c.pr.target)}</span></div>
              <div className="mt-4"><Bar value={c.pr.ratio} color="var(--accent)" height={7} /></div>
              <div className="tiny muted mt-8">Termina el {formatDate(c.pr.endsOn, { weekday: true })}</div>
            </div>
          ))}
        </div>
      )}

      <div className="section">
        <SectionHead title="Disponibles" />
        <div className="list">
          {available.map((c) => (
            <div key={c.id} className="list-row">
              {c.sport ? <SportBadge sport={c.sport} /> : <div className="ico" style={cssVar({ c: 'var(--accent)' })}><Flag size={18} /></div>}
              <div className="grow">
                <div className="small bold">{c.name}</div>
                <div className="tiny muted">{c.description}{c.sport ? ` · ${sportById(c.sport).name}` : ''}</div>
              </div>
              <button className="btn sm accent" onClick={() => { st.joinChallenge(c.id); toast(`Reto iniciado: ${c.name}`); }}>Unirme</button>
            </div>
          ))}
        </div>
      </div>

      {done.length > 0 && (
        <div className="section">
          <SectionHead title="Historial" />
          <div className="list">
            {done.map((c) => (
              <div key={c.id + c.joinedAt} className="list-row">
                {c.pr.status === 'completed' ? <Trophy size={18} color="var(--gold)" /> : <CheckCircle2 size={18} className="muted" />}
                <div className="grow">
                  <div className="small bold">{c.def.name}</div>
                  <div className="tiny muted">{c.pr.status === 'completed' ? `Completado el ${formatDate(c.pr.completedOn!, { year: true })}` : `No completado · ${fmtChallenge(c.def, c.pr.current)} de ${fmtChallenge(c.def, c.pr.target)}`}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
