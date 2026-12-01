import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartPulse, Info, Save, Sparkles } from 'lucide-react';
import type { RecoveryLog } from '@/domain/types';
import { useStore } from '@/store/store';
import { loadStatus, readinessScore } from '@/engine/load';
import { isValidLog } from '@/engine/validity';
import { BarChart, HBarList } from '@/components/Charts';
import { cssVar, Field, SectionHead, Stepper, toast, TopBar } from '@/ui/ui';
import { addDays, formatDate, today } from '@/utils/date';
import { useCoach } from './coachState';
import { generateOptions } from '@/engine/generator';
import { requestFromProfile } from '@/engine/planner';

const Scale = ({ label, value, onChange, low, high }: { label: string; value?: number; onChange: (v: number) => void; low: string; high: string }) => (
  <Field label={label}>
    <div className="row" style={{ ['--gap' as string]: '6px' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} className={`chip ${value === n ? 'on' : ''}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => onChange(n)} aria-pressed={value === n}>
          {n}
        </button>
      ))}
    </div>
    <div className="row between tiny muted"><span>{low}</span><span>{high}</span></div>
  </Field>
);

export const RecoveryScreen = () => {
  const st = useStore();
  const nav = useNavigate();
  const coach = useCoach();
  const t = today();
  const existing = st.recovery.find((r) => r.date === t);
  const [r, setR] = useState<RecoveryLog>(existing ?? { date: t, sleepHours: 7.5 });
  const status = loadStatus(st.logs, st.recovery);
  const color = status.zone === 'optimal' ? 'var(--green)' : status.zone === 'low' ? 'var(--cyan)' : status.zone === 'insufficient' ? 'var(--muted)' : status.zone === 'high' ? 'var(--orange)' : 'var(--red)';

  const recent = st.logs.filter((l) => l.date > addDays(t, -28) && isValidLog(l));
  const dist = { low: 0, moderate: 0, high: 0 };
  for (const l of recent) {
    const rpe = l.rpe ?? 5;
    dist[rpe <= 4 ? 'low' : rpe <= 7 ? 'moderate' : 'high'] += l.durationMin;
  }
  const easySession = () => {
    const req = requestFromProfile(st.profile, { sport: 'mobility', goal: 'mobility', minutes: 20, focus: 'mobility', easy: true });
    coach.set({ request: req, options: generateOptions(req) });
    nav('/coach/result');
  };

  return (
    <div className="screen">
      <TopBar back title="Recuperación y carga" />
      <div className="card accent" style={cssVar({ c: color })}>
        <div className="row">
          <div className="ico lg" style={cssVar({ c: color })}><HeartPulse size={22} /></div>
          <div className="grow">
            <div className="eyebrow">Estado de carga</div>
            <div className="h2" style={{ color }}>{status.label}</div>
          </div>
        </div>
        <p className="small text-2 mt-8">{status.advice}</p>
        <div className="grid-3 mt-16">
          <div><div className="num" style={{ fontSize: 22 }}>{status.acute}</div><div className="tiny muted">Carga 7 días</div></div>
          <div><div className="num" style={{ fontSize: 22 }}>{status.chronic}</div><div className="tiny muted">Media semanal (28 d)</div></div>
          <div><div className="num" style={{ fontSize: 22 }}>{status.ratio ?? '—'}</div><div className="tiny muted">Ratio agudo:crónico</div></div>
        </div>
      </div>

      <div className="section">
        <SectionHead title="Carga diaria (14 días)" />
        <div className="card">
          <BarChart data={status.dailyLoads.map((d) => ({ label: String(Number(d.date.slice(8))), value: d.load, detail: formatDate(d.date, { weekday: true }) }))} format={(v) => `${v} UA`} />
          <p className="tiny muted mt-8">Carga = minutos × esfuerzo percibido (RPE). Se mide en unidades arbitrarias (UA).</p>
        </div>
      </div>

      <div className="section">
        <SectionHead title="Distribución de intensidad (28 días)" />
        <div className="card">
          <HBarList
            format={(v) => `${v} min`}
            items={[
              { label: 'Suave (RPE ≤ 4)', value: dist.low, color: 'var(--green)' },
              { label: 'Moderada (RPE 5–7)', value: dist.moderate, color: 'var(--gold)' },
              { label: 'Alta (RPE ≥ 8)', value: dist.high, color: 'var(--orange)' },
            ]}
          />
        </div>
      </div>

      <div className="section">
        <SectionHead title="¿Cómo estás hoy?" />
        <div className="card stack">
          <Field label="Horas de sueño"><Stepper value={r.sleepHours} onChange={(sleepHours) => setR({ ...r, sleepHours })} step={0.5} decimals={1} min={0} max={14} unit="h" /></Field>
          <Scale label="Calidad del sueño" value={r.sleepQuality} onChange={(sleepQuality) => setR({ ...r, sleepQuality })} low="Mala" high="Excelente" />
          <Scale label="Fatiga" value={r.fatigue} onChange={(fatigue) => setR({ ...r, fatigue })} low="Fresco" high="Agotado" />
          <Scale label="Agujetas / molestias musculares" value={r.soreness} onChange={(soreness) => setR({ ...r, soreness })} low="Nada" high="Muchas" />
          <Scale label="Ánimo" value={r.mood} onChange={(mood) => setR({ ...r, mood })} low="Bajo" high="Muy bueno" />
          <Field label="Nota"><input className="input" value={r.note ?? ''} onChange={(e) => setR({ ...r, note: e.target.value || undefined })} placeholder="Opcional" /></Field>
          <div className="row between">
            <span className="small muted">Recuperación estimada: <b className="text-2">{readinessScore(r) ?? '—'}%</b></span>
            <button className="btn primary sm" onClick={() => { st.upsertRecovery({ ...r, demo: undefined }); toast('Registro guardado'); }}><Save size={15} /> Guardar</button>
          </div>
        </div>
      </div>

      <button className="card tap section row" onClick={easySession}>
        <div className="ico" style={cssVar({ c: 'var(--violet)' })}><Sparkles size={18} /></div>
        <div className="grow"><div className="bold small">Sesión suave de movilidad</div><div className="tiny muted">20 minutos para recuperar</div></div>
      </button>

      {st.recovery.length > 0 && (
        <div className="section">
          <SectionHead title="Últimos registros" />
          <div className="list">
            {[...st.recovery].reverse().slice(0, 7).map((x) => (
              <div key={x.date} className="list-row">
                <div className="grow"><div className="small bold">{formatDate(x.date, { weekday: true })}</div><div className="tiny muted">Sueño {x.sleepHours ?? '—'} h · fatiga {x.fatigue ?? '—'}/5 · agujetas {x.soreness ?? '—'}/5</div></div>
                <span className="num" style={{ fontSize: 18 }}>{readinessScore(x) ?? '—'}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="tiny muted section row" style={{ alignItems: 'flex-start' }}><Info size={14} style={{ flexShrink: 0 }} /> Herramienta orientativa basada en tus registros. No es un diagnóstico médico ni garantiza la prevención de lesiones. Ante dolor o molestias persistentes, consulta con un profesional sanitario.</p>
    </div>
  );
};
