import { useEffect, useRef } from 'react';
import { Minus, Plus, SkipForward } from 'lucide-react';
import { fmtDuration } from '@/utils/format';
import { useNow } from './useElapsed';
import { useStore } from '@/store/store';

let ctx: AudioContext | null = null;
export const beep = (times = 2) => {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      o.connect(g);
      g.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.25;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.start(t);
      o.stop(t + 0.2);
    }
  } catch {
    /* audio no disponible */
  }
};

export const notifyEnd = () => {
  beep();
  if (useStore.getState().settings.haptics) navigator.vibrate?.([200, 100, 200]);
};

/** Barra de descanso flotante. endAt = timestamp ms. */
export const RestBar = ({ endAt, total, onChange, onDone }: { endAt: number; total: number; onChange: (endAt: number, total: number) => void; onDone: () => void }) => {
  const now = useNow(250);
  const left = Math.max(0, Math.round((endAt - now) / 1000));
  const fired = useRef(false);
  useEffect(() => {
    fired.current = false;
  }, [endAt]);
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      notifyEnd();
      const t = setTimeout(onDone, 1200);
      return () => clearTimeout(t);
    }
  }, [left, onDone]);
  const pct = total ? left / total : 0;
  return (
    <div className="active-banner" style={{ bottom: 'calc(max(6px, var(--sa-b)) + var(--tabbar-h) + 12px)', background: 'var(--surface-3)', color: 'var(--text)', border: '1px solid var(--line-strong)', overflow: 'hidden' }} role="timer" aria-live="polite">
      <div style={{ position: 'absolute', left: 0, bottom: 0, height: 3, width: `${pct * 100}%`, background: 'var(--blue)', transition: 'width .25s linear' }} />
      <div className="grow">
        <div className="tiny muted">{left === 0 ? '¡A por la siguiente serie!' : 'Descanso'}</div>
        <div className="num" style={{ fontSize: 28 }}>
          {fmtDuration(left)}
        </div>
      </div>
      <button className="icon-btn sm" aria-label="Restar 15 segundos" onClick={() => onChange(endAt - 15000, total)}>
        <Minus size={16} />
      </button>
      <button className="icon-btn sm" aria-label="Sumar 15 segundos" onClick={() => onChange(endAt + 15000, total + 15)}>
        <Plus size={16} />
      </button>
      <button className="btn sm primary" onClick={onDone}>
        <SkipForward size={15} /> Saltar
      </button>
    </div>
  );
};
