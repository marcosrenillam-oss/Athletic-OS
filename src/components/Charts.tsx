import { useState } from 'react';

/**
 * Gráficas SVG propias. Reglas: una sola serie por gráfica con un único tono,
 * barras finas con extremo redondeado anclado a la base, ejes y rejilla
 * discretos, etiqueta directa solo en el valor destacado y tooltip al pulsar
 * o pasar el ratón por cada marca.
 */

export interface Point {
  label: string;
  value: number;
  detail?: string;
}

const W = 320;

export const BarChart = ({ data, height = 140, color = 'var(--blue)', format = (v: number) => String(Math.round(v)), highlightLast = true }: { data: Point[]; height?: number; color?: string; format?: (v: number) => string; highlightLast?: boolean }) => {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const padB = 20;
  const padT = 18;
  const ch = height - padB - padT;
  const slot = W / data.length;
  const bw = Math.min(22, slot * 0.56);
  const active = hover ?? (highlightLast ? data.length - 1 : null);
  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} role="img" aria-label="Gráfica de barras">
        {[0.5, 1].map((f) => (
          <line key={f} x1="0" x2={W} y1={padT + ch * (1 - f)} y2={padT + ch * (1 - f)} stroke="var(--line)" strokeDasharray="2 4" />
        ))}
        <line x1="0" x2={W} y1={padT + ch} y2={padT + ch} stroke="var(--line-strong)" />
        {data.map((d, i) => {
          const h = d.value > 0 ? Math.max(4, (d.value / max) * ch) : 0;
          const x = i * slot + (slot - bw) / 2;
          const y = padT + ch - h;
          const r = Math.min(4, bw / 2, h);
          const on = active === i;
          return (
            <g key={i}>
              {h > 0 && (
                <path
                  d={`M${x},${padT + ch} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${padT + ch}Z`}
                  fill={color}
                  opacity={active === null || on ? 1 : 0.45}
                />
              )}
              <text x={x + bw / 2} y={height - 5} textAnchor="middle" fontSize="10" fill="var(--muted)">
                {d.label}
              </text>
              {on && d.value > 0 && (
                <text x={x + bw / 2} y={y - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text)">
                  {format(d.value)}
                </text>
              )}
              <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
                <title>{`${d.label}: ${format(d.value)}${d.detail ? ` · ${d.detail}` : ''}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const LineChart = ({ data, height = 150, color = 'var(--blue)', format = (v: number) => String(Math.round(v)), area = true }: { data: Point[]; height?: number; color?: string; format?: (v: number) => string; area?: boolean }) => {
  const [hover, setHover] = useState<number | null>(null);
  if (!data.length) return null;
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || Math.max(1, max * 0.1);
  const lo = Math.max(0, min - span * 0.25);
  const hi = max + span * 0.2;
  const padB = 20;
  const padT = 22;
  const padX = 12;
  const ch = height - padB - padT;
  const xs = (i: number) => (data.length === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (data.length - 1));
  const ys = (v: number) => padT + ch - ((v - lo) / (hi - lo)) * ch;
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(d.value)}`).join(' ');
  const active = hover ?? data.length - 1;
  const gid = `lg${Math.round(Math.random() * 1e6)}`;
  const labelEvery = Math.ceil(data.length / 6);
  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} role="img" aria-label="Gráfica de evolución">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.28" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={padT + ch} y2={padT + ch} stroke="var(--line-strong)" />
        {area && data.length > 1 && <path d={`${path} L${xs(data.length - 1)},${padT + ch} L${xs(0)},${padT + ch}Z`} fill={`url(#${gid})`} />}
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <line x1={xs(active)} x2={xs(active)} y1={padT - 4} y2={padT + ch} stroke="var(--line-strong)" strokeDasharray="2 3" />
        {data.map((d, i) => (
          <g key={i}>
            {(i === active || data.length <= 12) && (
              <circle cx={xs(i)} cy={ys(d.value)} r={i === active ? 4.5 : 2.5} fill={i === active ? color : 'var(--surface-1)'} stroke={i === active ? 'var(--surface-1)' : color} strokeWidth="2" />
            )}
            {(i % labelEvery === 0 || i === data.length - 1) && (
              <text x={xs(i)} y={height - 5} textAnchor="middle" fontSize="10" fill="var(--muted)">
                {d.label}
              </text>
            )}
          </g>
        ))}
        <text x={Math.min(W - 30, Math.max(30, xs(active)))} y={Math.max(12, ys(data[active].value) - 10)} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text)">
          {format(data[active].value)}
        </text>
        {data.map((d, i) => (
          <rect
            key={`h${i}`}
            x={xs(i) - W / data.length / 2}
            width={W / data.length}
            y={0}
            height={height}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
          >
            <title>{`${d.label}: ${format(d.value)}${d.detail ? ` · ${d.detail}` : ''}`}</title>
          </rect>
        ))}
      </svg>
      {data[active].detail && <div className="tiny muted center">{data[active].detail}</div>}
    </div>
  );
};

/** Mini barras horizontales etiquetadas (identidad por texto, no solo por color). */
export const HBarList = ({ items, format = (v: number) => String(v) }: { items: { label: string; value: number; color: string; icon?: React.ReactNode }[]; format?: (v: number) => string }) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="stack" style={{ ['--gap' as string]: '10px' }}>
      {items.map((it) => (
        <div key={it.label} className="row" style={{ ['--gap' as string]: '10px' }}>
          {it.icon}
          <div className="grow">
            <div className="row between small">
              <span className="bold">{it.label}</span>
              <span className="text-2 kbd-num">{format(it.value)}</span>
            </div>
            <div className="bar mt-4">
              <span style={{ width: `${(it.value / max) * 100}%`, background: it.color }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
