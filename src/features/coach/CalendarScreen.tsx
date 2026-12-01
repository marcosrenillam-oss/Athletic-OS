import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, MoveHorizontal, Play, Plus, SkipForward, Trash2, Undo2 } from 'lucide-react';
import type { PlannedSession, SportId, WorkoutLog } from '@/domain/types';
import { useStore } from '@/store/store';
import { SPORTS, sportById, WEEKDAYS } from '@/data/catalog';
import { SportBadge, SportGlyph } from '@/components/SportIcon';
import { ChipSelect, confirmAction, cssVar, Field, Segmented, Sheet, Stepper, Switch, toast, TopBar } from '@/ui/ui';
import { addDays, addMonths, daysInMonth, formatDate, monthName, relativeDay, startOfMonth, startOfWeek, today, weekdayIndex } from '@/utils/date';
import { logSubtitle } from '@/features/train/History';
import { useStartPlan } from '@/features/train/useStartPlan';
import { isValidLog } from '@/engine/validity';

type View = 'day' | 'week' | 'month';

export const CalendarScreen = () => {
  const plans = useStore((s) => s.plans);
  const logs = useStore((s) => s.logs);
  const [view, setView] = useState<View>('week');
  const [sel, setSel] = useState(today());
  const [add, setAdd] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [touchDrag, setTouchDrag] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const update = useStore((s) => s.updatePlan);

  // Arrastre táctil: tras mantener pulsada una sesión, se suelta sobre un día de la cuadrícula
  useEffect(() => {
    if (!touchDrag) return;
    const cellAt = (t: Touch) => (document.elementFromPoint(t.clientX, t.clientY)?.closest('[data-date]') as HTMLElement | null)?.dataset.date ?? null;
    const move = (e: TouchEvent) => {
      e.preventDefault();
      setHover(cellAt(e.touches[0]));
    };
    const end = (e: TouchEvent) => {
      const date = cellAt(e.changedTouches[0]);
      if (date) {
        update(touchDrag, { date });
        toast(`Movida a ${relativeDay(date).toLowerCase()}`);
        setSel(date);
      }
      setTouchDrag(null);
      setHover(null);
    };
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    return () => {
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', end);
    };
  }, [touchDrag, update]);

  const byDate = useMemo(() => {
    const m: Record<string, { plans: PlannedSession[]; logs: WorkoutLog[] }> = {};
    for (const p of plans) (m[p.date] ??= { plans: [], logs: [] }).plans.push(p);
    for (const l of logs) (m[l.date] ??= { plans: [], logs: [] }).logs.push(l);
    return m;
  }, [plans, logs]);

  const shift = (n: number) => setSel(view === 'month' ? addMonths(sel, n) : addDays(sel, view === 'week' ? n * 7 : n));
  const title = view === 'month' ? `${monthName(sel)} ${sel.slice(0, 4)}` : view === 'week' ? `Semana del ${formatDate(startOfWeek(sel))}` : relativeDay(sel);

  const drop = (date: string) => {
    if (dragId) {
      update(dragId, { date });
      toast(`Movida a ${relativeDay(date).toLowerCase()}`);
    }
    setDragId(null);
  };

  const dayCell = (date: string, compact: boolean) => {
    const d = byDate[date];
    const isSel = date === sel;
    const isToday = date === today();
    const items = [...(d?.logs.filter(isValidLog).map((l) => ({ sport: l.sport, done: true })) ?? []), ...(d?.plans.filter((p) => p.status === 'planned').map((p) => ({ sport: p.sport, done: false })) ?? [])];
    return (
      <button
        key={date}
        data-date={date}
        onClick={() => setSel(date)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => drop(date)}
        aria-label={formatDate(date, { weekday: true })}
        style={{
          minHeight: compact ? 46 : 64,
          borderRadius: 12,
          padding: 4,
          background: hover === date ? 'color-mix(in srgb, var(--accent) 30%, var(--surface-1))' : isSel ? 'color-mix(in srgb, var(--accent) 14%, var(--surface-1))' : 'var(--surface-1)',
          border: `1px solid ${hover === date ? 'var(--accent)' : isToday ? 'var(--accent)' : 'var(--line)'}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
        }}
      >
        <span className="small" style={{ fontWeight: isToday ? 800 : 600, color: date.slice(5, 7) === sel.slice(5, 7) || view !== 'month' ? 'var(--text)' : 'var(--muted)' }}>
          {Number(date.slice(8))}
        </span>
        <span className="row" style={{ ['--gap' as string]: '2px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {items.slice(0, 3).map((it, i) => (
            <span key={i} className="dot" style={{ background: it.done ? sportById(it.sport).color : 'transparent', border: `1.5px solid ${sportById(it.sport).color}`, width: 7, height: 7 }} />
          ))}
        </span>
      </button>
    );
  };

  const monthDays = () => {
    const first = startOfMonth(sel);
    const lead = weekdayIndex(first);
    const n = daysInMonth(sel);
    const cells = Array.from({ length: Math.ceil((lead + n) / 7) * 7 }, (_, i) => addDays(first, i - lead));
    return cells;
  };

  return (
    <div className="screen">
      <TopBar back title="Calendario" right={<button className="icon-btn" aria-label="Añadir sesión" onClick={() => setAdd(true)}><Plus size={20} /></button>} />
      <Segmented value={view} onChange={setView} options={[{ id: 'day', label: 'Día' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mes' }]} />
      <div className="row between mt-16" style={{ marginBottom: 10 }}>
        <button className="icon-btn sm" aria-label="Anterior" onClick={() => shift(-1)}><ChevronLeft size={18} /></button>
        <button className="h3" style={{ textTransform: 'capitalize' }} onClick={() => setSel(today())}>{title}</button>
        <button className="icon-btn sm" aria-label="Siguiente" onClick={() => shift(1)}><ChevronRight size={18} /></button>
      </div>

      {view !== 'day' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 5, marginBottom: 5 }}>
            {WEEKDAYS.map((d) => <div key={d} className="tiny muted center">{d}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 5 }}>
            {(view === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(sel), i)) : monthDays()).map((d) => dayCell(d, view === 'month'))}
          </div>
          <div className="row tiny muted mt-8" style={{ ['--gap' as string]: '12px', justifyContent: 'center' }}>
            <span className="row" style={{ ['--gap' as string]: '4px' }}><span className="dot" style={{ background: 'var(--blue)' }} /> Completado</span>
            <span className="row" style={{ ['--gap' as string]: '4px' }}><span className="dot" style={{ border: '1.5px solid var(--blue)', background: 'transparent' }} /> Planificado</span>
          </div>
        </>
      )}

      {touchDrag && <div className="demo-banner mt-8" style={{ position: 'sticky', top: 8, zIndex: 5 }}>Arrastra hasta el día al que quieras moverla y suelta.</div>}
      <DayPanel date={sel} data={byDate[sel]} onDrag={setDragId} onTouchDrag={setTouchDrag} />
      <AddSheet open={add} date={sel} onClose={() => setAdd(false)} />
    </div>
  );
};

const DayPanel = ({ date, data, onDrag, onTouchDrag }: { date: string; data?: { plans: PlannedSession[]; logs: WorkoutLog[] }; onDrag: (id: string | null) => void; onTouchDrag: (id: string) => void }) => {
  const press = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.t);
    press.current = null;
  };
  const st = useStore();
  const nav = useNavigate();
  const start = useStartPlan();
  const [move, setMove] = useState<PlannedSession | null>(null);
  const [moveDate, setMoveDate] = useState(date);
  const plans = (data?.plans ?? []).filter((p) => p.status !== 'done');
  const logs = data?.logs ?? [];
  return (
    <div className="section">
      <div className="section-head">
        <h2 className="h3">{formatDate(date, { weekday: true })}</h2>
      </div>
      {plans.length === 0 && logs.length === 0 && <p className="small muted">Día libre. Toca + para añadir una sesión, un partido o un descanso.</p>}
      <div className="stack" style={{ ['--gap' as string]: '8px' }}>
        {plans.map((p) => (
          <div
            key={p.id}
            className="card tight"
            draggable
            onDragStart={() => onDrag(p.id)}
            onDragEnd={() => onDrag(null)}
            onTouchStart={(e) => {
              if (p.status !== 'planned') return;
              const t0 = e.touches[0];
              press.current = {
                x: t0.clientX,
                y: t0.clientY,
                t: setTimeout(() => {
                  navigator.vibrate?.(25);
                  onTouchDrag(p.id);
                  press.current = null;
                }, 380),
              };
            }}
            onTouchMove={(e) => {
              const t0 = e.touches[0];
              if (press.current && Math.hypot(t0.clientX - press.current.x, t0.clientY - press.current.y) > 8) cancelPress();
            }}
            onTouchEnd={cancelPress}
            style={{ opacity: p.status === 'skipped' ? 0.55 : 1, WebkitUserSelect: 'none', userSelect: 'none' }}
          >
            <div className="row">
              <SportBadge sport={p.sport} />
              <div className="grow">
                <div className="bold small ellipsis" style={{ textDecoration: p.status === 'skipped' ? 'line-through' : undefined }}>{p.isRest ? 'Descanso' : p.title}</div>
                <div className="tiny muted">{p.isRest ? 'Recuperación' : p.isMatch ? 'Partido' : `${p.minutes} min`}{p.programId ? ' · programa' : ''}{p.status === 'skipped' ? ' · omitida' : ''}</div>
              </div>
            </div>
            {!p.isRest && (
              <div className="row mt-8" style={{ ['--gap' as string]: '6px' }}>
                {p.status === 'planned' ? (
                  <>
                    <button className="btn sm primary grow" onClick={() => start(p)}><Play size={14} /> {p.date <= today() ? 'Hacer' : 'Empezar'}</button>
                    <button className="btn sm" aria-label="Mover" onClick={() => { setMove(p); setMoveDate(p.date); }}><MoveHorizontal size={15} /></button>
                    <button className="btn sm" aria-label="Omitir" onClick={() => st.updatePlan(p.id, { status: 'skipped' })}><SkipForward size={15} /></button>
                  </>
                ) : (
                  <button className="btn sm grow" onClick={() => st.updatePlan(p.id, { status: 'planned' })}><Undo2 size={14} /> Recuperar</button>
                )}
                <button className="btn sm" aria-label="Eliminar" onClick={async () => { if (await confirmAction('¿Eliminar del calendario?', { danger: true, ok: 'Eliminar' })) st.deletePlan(p.id); }}><Trash2 size={15} /></button>
              </div>
            )}
            {p.isRest && <button className="btn sm mt-8" onClick={() => st.deletePlan(p.id)}><Trash2 size={14} /> Quitar</button>}
          </div>
        ))}
        {logs.map((l) => (
          <button key={l.id} className="card tight tap row" onClick={() => nav(`/train/history/${l.id}`)} style={cssVar({ c: sportById(l.sport).color })}>
            <div className="ico" style={{ background: sportById(l.sport).color, color: '#0b0e15' }}><Check size={18} strokeWidth={3} /></div>
            <div className="grow">
              <div className="bold small ellipsis">{l.title}</div>
              <div className="tiny muted">{logSubtitle(l)}</div>
            </div>
            <SportGlyph sport={l.sport} size={16} />
          </button>
        ))}
      </div>
      <Sheet open={!!move} onClose={() => setMove(null)} title="Mover sesión" footer={<button className="btn primary block" onClick={() => { if (move) { st.updatePlan(move.id, { date: moveDate }); toast(`Movida a ${relativeDay(moveDate).toLowerCase()}`); } setMove(null); }}>Mover</button>}>
        <div className="row">
          <button className="btn" aria-label="Día anterior" onClick={() => setMoveDate(addDays(moveDate, -1))}><ChevronLeft size={18} /></button>
          <input className="input grow" type="date" value={moveDate} onChange={(e) => setMoveDate(e.target.value || moveDate)} />
          <button className="btn" aria-label="Día siguiente" onClick={() => setMoveDate(addDays(moveDate, 1))}><ChevronRight size={18} /></button>
        </div>
        <p className="small muted mt-8">{relativeDay(moveDate)}</p>
      </Sheet>
    </div>
  );
};

const AddSheet = ({ open, date, onClose }: { open: boolean; date: string; onClose: () => void }) => {
  const st = useStore();
  const [kind, setKind] = useState<'session' | 'match' | 'rest' | 'routine'>('session');
  const [d, setD] = useState(date);
  const [sport, setSport] = useState<SportId>('gym');
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(45);
  const [routineId, setRoutineId] = useState('');
  const [repeat, setRepeat] = useState(false);
  const [weeks, setWeeks] = useState(4);
  const [last, setLast] = useState(open);
  if (open !== last) {
    setLast(open);
    if (open) setD(date < today() ? today() : date);
  }
  const save = () => {
    const routine = st.routines.find((r) => r.id === routineId);
    const base: Omit<PlannedSession, 'id' | 'status'> =
      kind === 'rest'
        ? { date: d, sport: 'recovery', title: 'Descanso', minutes: 0, isRest: true }
        : kind === 'match'
          ? { date: d, sport: 'football', title: title || 'Partido', minutes: 90, isMatch: true }
          : kind === 'routine' && routine
            ? { date: d, sport: routine.sport, title: routine.name, minutes, routineId: routine.id }
            : { date: d, sport, title: title || sportById(sport).name, minutes };
    st.addPlans(Array.from({ length: repeat ? weeks : 1 }, (_, i) => ({ ...base, date: addDays(d, i * 7) })));
    toast(repeat ? `${weeks} sesiones añadidas` : 'Añadido al calendario');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Añadir al calendario" footer={<button className="btn primary block" disabled={kind === 'routine' && !routineId} onClick={save}>Añadir</button>}>
      <div className="stack">
        <Segmented value={kind} onChange={setKind} options={[{ id: 'session', label: 'Sesión' }, { id: 'routine', label: 'Rutina' }, { id: 'match', label: 'Partido' }, { id: 'rest', label: 'Descanso' }]} />
        <Field label="Fecha"><input className="input" type="date" value={d} onChange={(e) => setD(e.target.value || d)} /></Field>
        {kind === 'session' && (
          <>
            <Field label="Deporte"><ChipSelect value={sport} onChange={(v) => setSport(v as SportId)} options={SPORTS.map((s) => ({ id: s.id, label: s.name, color: s.color }))} /></Field>
            <Field label="Título"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={sportById(sport).name} /></Field>
          </>
        )}
        {kind === 'routine' && (
          <Field label="Rutina" hint={st.routines.length ? undefined : 'Aún no tienes rutinas guardadas.'}>
            <select className="select" value={routineId} onChange={(e) => setRoutineId(e.target.value)}>
              <option value="">Elegir…</option>
              {st.routines.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
        )}
        {kind === 'match' && <Field label="Rival / título"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Partido" /></Field>}
        {(kind === 'session' || kind === 'routine') && <Field label="Duración"><Stepper value={minutes} onChange={setMinutes} step={5} min={5} max={240} unit="min" /></Field>}
        <div className="row">
          <span className="grow small">Repetir cada semana</span>
          <Switch label="Repetir" on={repeat} onChange={setRepeat} />
        </div>
        {repeat && <Field label="Número de semanas"><Stepper value={weeks} onChange={setWeeks} min={2} max={16} /></Field>}
      </div>
    </Sheet>
  );
};
