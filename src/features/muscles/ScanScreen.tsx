import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Check, ImagePlus, Lock, RotateCcw, ScanLine, Trash2 } from 'lucide-react';
import type { BodyScan, MuscleId } from '@/domain/types';
import { bodyOf } from '@/domain/profile';
import { useStore } from '@/store/store';
import { analyzePhysique, type PhysiqueResult } from '@/engine/physique';
import { tierOf } from '@/engine/standards';
import { BODY_TYPES } from '@/data/bodyTypes';
import { muscleById } from '@/data/catalog';
import { TierBadge } from '@/components/TierBadge';
import { confirmAction, SectionHead, Switch, toast, TopBar } from '@/ui/ui';
import { formatDate, today } from '@/utils/date';
import { uid } from '@/utils/id';
import { fmtNumber } from '@/utils/format';
import { imageToCanvas, loadAnalyzer, measurePose, PhotoError, thumbnail, type PoseMeasurement } from '@/features/body/poseAnalyzer';

type Phase = { k: 'idle' } | { k: 'loading' } | { k: 'analyzing' } | { k: 'error'; msg: string } | { k: 'done'; m: PoseMeasurement; r: PhysiqueResult; canvas: HTMLCanvasElement };

/** Figura en "A" para enseñar la postura. */
const PoseGuide = () => (
  <svg width="74" height="120" viewBox="0 0 74 120" aria-hidden>
    <g fill="none" stroke="var(--accent)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="37" cy="13" r="8" />
      <path d="M 37,22 L 37,62" />
      <path d="M 25,28 L 49,28" />
      <path d="M 25,28 L 12,58 M 49,28 L 62,58" />
      <path d="M 31,62 L 43,62 M 31,62 L 27,112 M 43,62 L 47,112" />
    </g>
  </svg>
);

export const ScanScreen = () => {
  const profile = useStore((s) => s.profile)!;
  const scans = useStore((s) => s.bodyScans);
  const save = useStore((s) => s.saveBodyScan);
  const del = useStore((s) => s.deleteBodyScan);
  const nav = useNavigate();
  const sex = bodyOf(profile);
  const [phase, setPhase] = useState<Phase>({ k: 'idle' });
  const [keepPhoto, setKeepPhoto] = useState(false);
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const prev = scans[scans.length - 1];

  // Precarga del analizador mientras se leen las instrucciones
  useEffect(() => {
    void loadAnalyzer().catch(() => {});
  }, []);

  const run = async (file?: File) => {
    if (!file) return;
    try {
      setPhase({ k: 'loading' });
      const canvas = await imageToCanvas(file);
      await loadAnalyzer();
      setPhase({ k: 'analyzing' });
      const m = await measurePose(canvas);
      const r = analyzePhysique(sex, m.ratios, m.reliable, profile.heightCm);
      // Dibujamos las medidas sobre la foto
      const ctx = canvas.getContext('2d')!;
      const lw = Math.max(2, canvas.width / 220);
      ctx.lineCap = 'round';
      for (const l of m.lines) {
        ctx.strokeStyle = 'rgba(0,0,0,.55)';
        ctx.lineWidth = lw + 2;
        ctx.beginPath();
        ctx.moveTo(...l.a);
        ctx.lineTo(...l.b);
        ctx.stroke();
        ctx.strokeStyle = '#a6ee4a';
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      setPhase({ k: 'done', m, r, canvas });
    } catch (e) {
      setPhase({ k: 'error', msg: e instanceof PhotoError ? e.message : 'No se ha podido analizar la foto. Prueba con otra con buena luz y el cuerpo entero.' });
    }
  };

  useEffect(() => {
    if (phase.k === 'done' && view.current) {
      view.current.innerHTML = '';
      phase.canvas.style.width = '100%';
      phase.canvas.style.height = 'auto';
      phase.canvas.style.borderRadius = '16px';
      phase.canvas.style.display = 'block';
      view.current.appendChild(phase.canvas);
    }
  }, [phase]);

  const onSave = () => {
    if (phase.k !== 'done') return;
    const scan: BodyScan = {
      id: uid('scan'),
      date: today(),
      sex,
      heightCm: profile.heightCm,
      ratios: phase.m.ratios,
      reliable: phase.m.reliable,
      bodyType: phase.r.bodyType,
      scores: phase.r.scores,
      warnings: phase.m.warnings,
      thumb: keepPhoto ? thumbnail(phase.canvas) : undefined,
    };
    save(scan);
    toast('Análisis guardado');
    nav('/muscles');
  };

  const delta = (key: 'shoulders' | 'waist' | 'arm' | 'thigh', cur: number) => {
    if (!prev || !(prev.ratios[key] > 0) || !(cur > 0)) return null;
    const d = ((cur - prev.ratios[key]) / prev.ratios[key]) * 100;
    if (Math.abs(d) < 1) return 'igual que la última vez';
    return `${d > 0 ? '+' : ''}${fmtNumber(d, 1)} % desde ${formatDate(prev.date)}`;
  };

  return (
    <div className="screen">
      <TopBar back title="Análisis corporal" />
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void run(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={gal} type="file" accept="image/*" hidden onChange={(e) => { void run(e.target.files?.[0]); e.target.value = ''; }} />

      {phase.k !== 'done' && (
        <>
          <div className="card row" style={{ ['--gap' as string]: '14px', alignItems: 'center', background: 'var(--hero)' }}>
            <PoseGuide />
            <div className="grow small text-2 stack" style={{ ['--gap' as string]: '6px' }}>
              <div className="h3" style={{ color: 'var(--text)' }}>Cómo hacer la foto</div>
              <div>• De frente y de cuerpo entero, de la cabeza a los pies.</div>
              <div>• Brazos algo separados del cuerpo, piernas rectas.</div>
              <div>• Ropa ajustada (o de deporte) y buena luz.</div>
              <div>• Móvil a la altura del pecho, a 2–3 m.</div>
            </div>
          </div>

          {phase.k === 'error' && (
            <div className="card mt-8" style={{ borderColor: 'color-mix(in srgb, var(--red) 45%, transparent)' }}>
              <div className="small bold" style={{ color: 'var(--red)' }}>{phase.msg}</div>
              <div className="tiny muted mt-4">Revisa los consejos de arriba y prueba otra vez.</div>
            </div>
          )}

          {(phase.k === 'loading' || phase.k === 'analyzing') && (
            <div className="card mt-8 row">
              <ScanLine size={20} color="var(--accent)" className="spin-soft" />
              <div className="grow">
                <div className="small bold">{phase.k === 'loading' ? 'Preparando el analizador…' : 'Analizando tu silueta…'}</div>
                <div className="tiny muted">{phase.k === 'loading' ? 'La primera vez descarga unos 19 MB; después funciona sin conexión.' : 'Midiendo hombros, cintura, cadera, brazos y piernas.'}</div>
              </div>
            </div>
          )}

          <div className="grid-2 mt-16">
            <button className="btn primary lg" disabled={phase.k === 'loading' || phase.k === 'analyzing'} onClick={() => cam.current?.click()}>
              <Camera size={18} /> Hacer foto
            </button>
            <button className="btn lg" disabled={phase.k === 'loading' || phase.k === 'analyzing'} onClick={() => gal.current?.click()}>
              <ImagePlus size={18} /> Galería
            </button>
          </div>
          <p className="tiny muted row mt-8" style={{ ['--gap' as string]: '6px', alignItems: 'flex-start' }}>
            <Lock size={12} style={{ flexShrink: 0, marginTop: 2 }} /> La foto se analiza en tu móvil y no se envía a ningún sitio. Es una estimación por proporciones, no una prueba médica ni de composición corporal.
          </p>
          {!profile.heightCm && <p className="tiny muted">Añade tu altura en Perfil para ver las medidas aproximadas en centímetros.</p>}
        </>
      )}

      {phase.k === 'done' && (
        <>
          <div className="row" style={{ ['--gap' as string]: '12px', alignItems: 'flex-start' }}>
            <div ref={view} style={{ width: '38%', flexShrink: 0 }} />
            <div className="grow stack" style={{ ['--gap' as string]: '8px', minWidth: 0 }}>
              <div className="eyebrow">Tipo de cuerpo</div>
              <div className="display" style={{ fontSize: 24, lineHeight: 1.05 }}>{BODY_TYPES[sex][phase.r.bodyType].name}</div>
              <div className="tiny text-2">{BODY_TYPES[sex][phase.r.bodyType].description}</div>
              {phase.m.warnings.map((w) => (
                <div key={w} className="tiny" style={{ color: 'var(--gold)' }}>⚠ {w}</div>
              ))}
            </div>
          </div>

          <div className="section">
            <SectionHead title="Medidas y nivel por zona" />
            <div className="list">
              {phase.r.measures.map((x) => {
                const t = tierOf(x.score);
                const d = x.key === 'shoulders' || x.key === 'arm' || x.key === 'thigh' ? delta(x.key, phase.m.ratios[x.key]) : x.key === 'lean' ? delta('waist', phase.m.ratios.waist) : null;
                return (
                  <div key={x.key} className="list-row">
                    <TierBadge rank={x.reliable ? t.tier.id : 'none'} sub={x.reliable ? t.sub : undefined} size={36} />
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="row between small" style={{ flexWrap: 'nowrap' }}>
                        <span className="bold ellipsis">{x.name}</span>
                        <span className="tiny bold" style={{ whiteSpace: 'nowrap' }}>{x.label}</span>
                      </div>
                      <div className="tiny muted">{x.reliable ? x.display : 'No se ha podido medir en esta foto'}</div>
                      {d && <div className="tiny" style={{ color: 'var(--accent)' }}>{d}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {phase.r.symmetry.length > 0 && (
            <div className="section">
              <SectionHead title="Simetría" />
              <div className="card stack" style={{ ['--gap' as string]: '6px' }}>
                {phase.r.symmetry.map((s) => (
                  <div key={s.label} className="small row" style={{ ['--gap' as string]: '8px' }}>
                    <span className="dot" style={{ width: 8, height: 8, background: s.diffPct < 5 ? 'var(--green)' : s.diffPct < 9 ? 'var(--gold)' : 'var(--red)' }} />
                    {s.label}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="section">
            <SectionHead title="Qué mejorar" />
            <div className="card stack" style={{ ['--gap' as string]: '8px' }}>
              {phase.r.improvements.map((t) => (
                <div key={t} className="small text-2 row" style={{ alignItems: 'flex-start', ['--gap' as string]: '8px' }}>
                  <Check size={14} color="var(--accent)" style={{ flexShrink: 0, marginTop: 3 }} /> {t}
                </div>
              ))}
              <div className="tiny muted">Prioridad por tu tipo de cuerpo: {phase.r.priorities.map((p: MuscleId) => muscleById(p).name.toLowerCase()).join(', ')}.</div>
            </div>
          </div>

          <div className="card row section">
            <div className="grow">
              <div className="small bold">Guardar miniatura de la foto</div>
              <div className="tiny muted">Para comparar tu evolución. Se queda solo en este móvil.</div>
            </div>
            <Switch on={keepPhoto} onChange={setKeepPhoto} label="Guardar miniatura" />
          </div>
          <div className="grid-2 mt-16">
            <button className="btn lg" onClick={() => setPhase({ k: 'idle' })}>
              <RotateCcw size={16} /> Repetir
            </button>
            <button className="btn primary lg" onClick={onSave}>
              <Check size={16} /> Guardar
            </button>
          </div>
          <p className="tiny muted mt-8">Al guardar, las zonas medidas suman a tu nivel por músculo junto con tus marcas de fuerza y resistencia.</p>
        </>
      )}

      {scans.length > 0 && phase.k !== 'done' && (
        <div className="section">
          <SectionHead title="Tus análisis" />
          <div className="list">
            {[...scans].reverse().map((s) => (
              <div key={s.id} className="list-row">
                {s.thumb ? <img src={s.thumb} alt="" style={{ width: 36, height: 48, objectFit: 'cover', borderRadius: 8 }} /> : <ScanLine size={22} />}
                <div className="grow">
                  <div className="small bold">{BODY_TYPES[s.sex][s.bodyType].name}</div>
                  <div className="tiny muted">
                    {formatDate(s.date)} · hombros/cintura {s.ratios.waist > 0 ? fmtNumber(s.ratios.shoulders / s.ratios.waist, 2) : '—'}
                  </div>
                </div>
                <button
                  className="icon-btn"
                  aria-label="Borrar análisis"
                  onClick={async () => {
                    if (await confirmAction('¿Borrar este análisis?', { detail: 'Se borrará el análisis y su miniatura.', danger: true, ok: 'Borrar' })) del(s.id);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
