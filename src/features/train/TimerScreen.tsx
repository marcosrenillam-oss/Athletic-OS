import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Field, Ring, Segmented, Stepper, TopBar } from '@/ui/ui';
import { fmtDuration } from '@/utils/format';
import { notifyEnd, beep } from './restTimer';

type Mode = 'rest' | 'interval' | 'stopwatch';

/** Temporizadores: descanso, intervalos (HIIT/Tabata/EMOM) y cronómetro. */
export const TimerScreen = () => {
  const [mode, setMode] = useState<Mode>('interval');
  const [rest, setRest] = useState(90);
  const [work, setWork] = useState(40);
  const [off, setOff] = useState(20);
  const [rounds, setRounds] = useState(8);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // ms
  const last = useRef<number | null>(null);
  const prevPhase = useRef<string>('');

  useEffect(() => {
    if (!running) {
      last.current = null;
      return;
    }
    const t = setInterval(() => {
      const now = Date.now();
      setElapsed((e) => e + (last.current ? now - last.current : 0));
      last.current = now;
    }, 100);
    return () => clearInterval(t);
  }, [running]);

  const sec = elapsed / 1000;
  let label = '';
  let display = 0;
  let progress = 0;
  let finished = false;
  if (mode === 'stopwatch') {
    display = sec;
    progress = (sec % 60) / 60;
    label = 'Cronómetro';
  } else if (mode === 'rest') {
    display = Math.max(0, rest - sec);
    progress = display / rest;
    finished = display <= 0;
    label = finished ? '¡Tiempo!' : 'Descanso';
  } else {
    const cycle = work + off;
    const total = cycle * rounds - off;
    finished = sec >= total;
    const inCycle = sec % cycle;
    const round = Math.min(rounds, Math.floor(sec / cycle) + 1);
    const isWork = inCycle < work;
    display = finished ? 0 : isWork ? work - inCycle : cycle - inCycle;
    progress = finished ? 0 : isWork ? display / work : display / off;
    label = finished ? 'Completado' : `${isWork ? 'Trabajo' : 'Descanso'} · ronda ${round}/${rounds}`;
  }

  useEffect(() => {
    const phase = label.split(' ·')[0];
    if (running && prevPhase.current && phase !== prevPhase.current) {
      if (finished) notifyEnd();
      else beep(1);
    }
    prevPhase.current = phase;
    if (finished && running) setRunning(false);
  }, [label, running, finished]);

  const reset = () => {
    setRunning(false);
    setElapsed(0);
    prevPhase.current = '';
  };
  const isWorkPhase = label.startsWith('Trabajo');

  return (
    <div className="screen">
      <TopBar back title="Temporizador" />
      <Segmented value={mode} onChange={(m) => { setMode(m); reset(); }} options={[{ id: 'interval', label: 'Intervalos' }, { id: 'rest', label: 'Descanso' }, { id: 'stopwatch', label: 'Cronómetro' }]} />
      <div className="center" style={{ display: 'grid', placeItems: 'center', margin: '28px 0' }}>
        <Ring value={progress} size={250} stroke={12} color={mode === 'interval' ? (isWorkPhase ? 'var(--lime)' : 'var(--cyan)') : 'var(--blue)'}>
          <div>
            <div className="num" style={{ fontSize: 64 }}>{fmtDuration(Math.ceil(display - (mode === 'stopwatch' ? 0.999 : 0)))}</div>
            <div className="small muted mt-8">{label}</div>
          </div>
        </Ring>
      </div>
      <div className="row">
        <button className="btn lg" aria-label="Reiniciar" onClick={reset}><RotateCcw size={20} /></button>
        <button className={`btn lg grow ${running ? '' : 'primary'}`} onClick={() => { if (finished) reset(); setRunning(!running); }}>
          {running ? <><Pause size={20} /> Pausar</> : <><Play size={20} /> {elapsed ? 'Continuar' : 'Iniciar'}</>}
        </button>
      </div>
      {mode === 'rest' && (
        <div className="section">
          <Field label="Duración"><Stepper value={rest} onChange={(v) => { setRest(v); reset(); }} step={15} min={5} max={900} unit="s" /></Field>
          <div className="chips mt-8">{[30, 60, 90, 120, 180].map((v) => <button key={v} className={`chip ${rest === v ? 'on' : ''}`} onClick={() => { setRest(v); reset(); }}>{v}s</button>)}</div>
        </div>
      )}
      {mode === 'interval' && (
        <div className="section stack">
          <div className="chips">
            {[['Tabata', 20, 10, 8], ['HIIT 40/20', 40, 20, 8], ['EMOM 10', 60, 0, 10], ['30/30', 30, 30, 10]].map(([n, w, o, r]) => (
              <button key={n as string} className={`chip ${work === w && off === o && rounds === r ? 'on' : ''}`} onClick={() => { setWork(w as number); setOff(o as number); setRounds(r as number); reset(); }}>{n}</button>
            ))}
          </div>
          <div className="grid-3">
            <Field label="Trabajo"><Stepper value={work} onChange={(v) => { setWork(v); reset(); }} step={5} min={5} max={600} /></Field>
            <Field label="Descanso"><Stepper value={off} onChange={(v) => { setOff(v); reset(); }} step={5} min={0} max={600} /></Field>
            <Field label="Rondas"><Stepper value={rounds} onChange={(v) => { setRounds(v); reset(); }} min={1} max={50} /></Field>
          </div>
        </div>
      )}
    </div>
  );
};
