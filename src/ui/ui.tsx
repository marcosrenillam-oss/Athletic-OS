import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Minus, Plus, X } from 'lucide-react';
import { create } from 'zustand';

type Style = CSSProperties & Record<`--${string}`, string | number>;
export const cssVar = (vars: Record<string, string | number | undefined>): Style => {
  const s: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) if (v !== undefined) s[`--${k}`] = v;
  return s as Style;
};

// ───────── Cabecera ─────────
export const TopBar = ({ title, eyebrow, back, right }: { title?: ReactNode; eyebrow?: ReactNode; back?: boolean | string; right?: ReactNode }) => {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn" aria-label="Volver" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}>
          <ChevronLeft size={20} />
        </button>
      )}
      <div className="title">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        {title && <h1 className={back ? 'h2 ellipsis' : 'h1'}>{title}</h1>}
      </div>
      {right}
    </header>
  );
};

export const SectionHead = ({ title, action, onAction, to }: { title: ReactNode; action?: string; onAction?: () => void; to?: string }) => {
  const nav = useNavigate();
  return (
    <div className="section-head">
      <h2 className="h3">{title}</h2>
      {action && (
        <button className="link" onClick={() => (to ? nav(to) : onAction?.())}>
          {action}
        </button>
      )}
    </div>
  );
};

// ───────── Hoja inferior ─────────
export const Sheet = ({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode }) => {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <div className="grow h3">{title}</div>
          <button className="icon-btn sm plain" aria-label="Cerrar" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
};

// ───────── Toast y confirmación ─────────
interface UiState {
  toast: { id: number; text: string; icon?: ReactNode } | null;
  confirm: { text: string; detail?: string; danger?: boolean; ok: string; resolve: (v: boolean) => void } | null;
}
const useUi = create<UiState>(() => ({ toast: null, confirm: null }));

export const toast = (text: string, icon?: ReactNode) => {
  const id = Date.now();
  useUi.setState({ toast: { id, text, icon } });
  setTimeout(() => useUi.getState().toast?.id === id && useUi.setState({ toast: null }), 2600);
};

export const confirmAction = (text: string, opts: { detail?: string; danger?: boolean; ok?: string } = {}) =>
  new Promise<boolean>((resolve) => useUi.setState({ confirm: { text, detail: opts.detail, danger: opts.danger, ok: opts.ok ?? 'Confirmar', resolve } }));

export const UiHost = () => {
  const { toast: t, confirm: c } = useUi();
  const close = (v: boolean) => {
    c?.resolve(v);
    useUi.setState({ confirm: null });
  };
  return (
    <>
      {t && (
        <div className="toast" role="status">
          {t.icon}
          {t.text}
        </div>
      )}
      <Sheet open={!!c} onClose={() => close(false)} title={c?.text}>
        {c?.detail && <p className="text-2 small">{c.detail}</p>}
        <div className="row mt-16">
          <button className="btn grow" onClick={() => close(false)}>
            Cancelar
          </button>
          <button className={`btn grow ${c?.danger ? 'danger' : 'primary'}`} onClick={() => close(true)}>
            {c?.ok}
          </button>
        </div>
      </Sheet>
    </>
  );
};

// ───────── Controles ─────────
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === value} className={o.id === value ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Chip = ({ on, onClick, children, color, small }: { on?: boolean; onClick?: () => void; children: ReactNode; color?: string; small?: boolean }) => (
  <button type="button" className={`chip ${on ? 'on' : ''} ${small ? 'sm' : ''}`} style={cssVar({ c: color })} aria-pressed={on} onClick={onClick}>
    {children}
  </button>
);

export function ChipSelect<T extends string>({ options, value, onChange, multi, scroll }: { options: { id: T; label: ReactNode; color?: string }[]; value: T[] | T; onChange: (v: T[] | T) => void; multi?: boolean; scroll?: boolean }) {
  const sel = Array.isArray(value) ? value : [value];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // En filas desplazables, muestra la opción seleccionada al abrir
    const el = ref.current;
    const on = el?.querySelector<HTMLElement>('.chip.on');
    if (scroll && el && on && (on.offsetLeft + on.offsetWidth > el.scrollLeft + el.clientWidth || on.offsetLeft < el.scrollLeft)) {
      el.scrollLeft = on.offsetLeft - 16;
    }
  }, [scroll]);
  return (
    <div ref={ref} className={`chips ${scroll ? 'scroll' : ''}`}>
      {options.map((o) => (
        <Chip
          key={o.id}
          color={o.color}
          on={sel.includes(o.id)}
          onClick={() => (multi ? onChange(sel.includes(o.id) ? sel.filter((x) => x !== o.id) : [...sel, o.id]) : onChange(o.id))}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

export const Stepper = ({ value, onChange, step = 1, min = 0, max = 9999, unit, decimals = 0 }: { value: number | undefined; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string; decimals?: number }) => {
  const [txt, setTxt] = useState(value === undefined ? '' : String(value));
  useEffect(() => {
    setTxt(value === undefined ? '' : String(value));
  }, [value]);
  const commit = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 10 ** decimals) / 10 ** decimals)));
  return (
    <div className="stepper">
      <button type="button" aria-label="Menos" onClick={() => commit((value ?? 0) - step)}>
        <Minus size={18} />
      </button>
      <input
        inputMode={decimals ? 'decimal' : 'numeric'}
        value={txt}
        onChange={(e) => setTxt(e.target.value)}
        onBlur={() => {
          const n = parseFloat(txt.replace(',', '.'));
          if (!isNaN(n)) commit(n);
          else setTxt(value === undefined ? '' : String(value));
        }}
      />
      {unit && <span className="unit">{unit}</span>}
      <button type="button" aria-label="Más" onClick={() => commit((value ?? 0) + step)}>
        <Plus size={18} />
      </button>
    </div>
  );
};

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />
);

export const Bar = ({ value, color, height }: { value: number; color?: string; height?: number }) => (
  <div className="bar" style={height ? { height } : undefined}>
    <span style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, ...cssVar({ c: color }) }} />
  </div>
);

let ringId = 0;
export const Ring = ({ value, size = 64, stroke = 7, color = 'var(--blue)', track = 'var(--surface-3)', gradient, children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; gradient?: [string, string]; children?: ReactNode }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [gid] = useState(() => `ring${ringId++}`);
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden>
        {gradient && (
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={gradient[0]} />
              <stop offset="1" stopColor={gradient[1]} />
            </linearGradient>
          </defs>
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={gradient ? `url(#${gid})` : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{children}</div>
    </div>
  );
};

export const Empty = ({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) => (
  <div className="empty">
    {icon && <div className="ico lg">{icon}</div>}
    <div className="h3" style={{ color: 'var(--text)' }}>
      {title}
    </div>
    {text && <p className="small mt-4">{text}</p>}
    {action && <div className="mt-16">{action}</div>}
  </div>
);

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <div className="field">
    <label>{label}</label>
    {children}
    {hint && <span className="tiny muted">{hint}</span>}
  </div>
);

/**
 * Campo numérico que respeta lo que se escribe (permite "22," o "22.5")
 * y solo comunica valores válidos.
 */
export const NumInput = ({ value, onChange, className = 'set-input', label, decimal = true, placeholder = '0' }: { value: number | undefined; onChange: (v: number | undefined) => void; className?: string; label: string; decimal?: boolean; placeholder?: string }) => {
  const fmt = (v: number | undefined) => (v === undefined ? '' : String(v).replace('.', ','));
  const [txt, setTxt] = useState(fmt(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setTxt(fmt(value));
  }, [value, focused]);
  return (
    <input
      className={className}
      inputMode={decimal ? 'decimal' : 'numeric'}
      aria-label={label}
      placeholder={placeholder}
      value={txt}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        setTxt(fmt(value));
      }}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.,]/g, '');
        setTxt(t);
        if (t === '') return onChange(undefined);
        const n = parseFloat(t.replace(',', '.'));
        if (!isNaN(n)) onChange(n);
      }}
    />
  );
};
