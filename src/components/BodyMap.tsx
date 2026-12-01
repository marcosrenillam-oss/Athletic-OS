import type { MuscleId } from '@/domain/types';
import { muscleById } from '@/data/catalog';

/**
 * Mapa anatómico ilustrado (vista frontal y trasera).
 *
 * Cada músculo se dibuja con sus porciones reales (p. ej. cuádriceps = vasto
 * lateral + recto femoral + vasto medial; gemelo = dos cabezas + sóleo), con
 * estrías orientadas según la dirección de sus fibras y sombreado volumétrico.
 *
 * Coordenadas: se escriben como (dx, y), donde dx es la distancia al eje
 * central hacia el lado izquierdo de la imagen. El lado derecho se obtiene por
 * simetría. La silueta femenina se obtiene deformando la masculina con
 * proporciones propias (hombros, cintura y caderas), de modo que todos los
 * músculos encajan en ambas.
 */

interface Shape {
  m: MuscleId;
  d: string;
  a: number; // ángulo de las fibras (grados)
  mid?: boolean; // se dibuja una sola vez en el eje
}

// ───────────────────────── Silueta ─────────────────────────

const SILHOUETTE = `M 0,61 L 9,61 C 9.5,67 10.5,72 13,76 C 22,79.5 34,80 42,82 C 49,84 52.5,92 52.5,104
C 53.5,122 55,142 56,160 C 58.5,176 59,192 57,208 L 55,230 C 57.5,242 56.5,256 51.5,262 C 47.5,264.5 44,258 44,248
L 45,232 C 43,214 41,196 41,180 L 41,166 C 40.5,150 38.5,128 36.5,106 C 35,122 30.5,140 28,156
C 27,170 31,180 33,194 C 34,214 32,244 28.5,272 C 26.5,288 24,296 23,302 C 26,318 26.5,338 23.5,354
C 20.5,370 17.5,384 16,394 C 18,402 20.5,410 14,412 L 6,412 C 5,406 6,400 7,394 C 7,376 6,354 7,336
C 8,320 8,310 8,302 C 6,282 4,254 2.5,226 L 0,212 Z`;

// ───────────────────────── Músculos ─────────────────────────

const FRONT: Shape[] = [
  { m: 'traps', a: 25, d: 'M 9.5,64 C 11.5,71 17,76 30,79.5 L 19,80.5 C 14,78 11,74 9,69 Z' },
  { m: 'chest', a: 8, d: 'M 1,85.5 C 10,82.5 21,82.5 29,84.5 C 33.5,91 36.5,103 36,112 C 30,121.5 16,125.5 1,122 Z' },
  { m: 'obliques', a: 30, d: 'M 34,117 L 27.5,121 L 33,124.5 Z' },
  { m: 'obliques', a: 30, d: 'M 32.5,127 L 26,131 L 31,134 Z' },
  { m: 'obliques', a: 30, d: 'M 30.5,136.5 L 25,140 L 29.5,143.5 Z' },
  { m: 'obliques', a: 55, d: 'M 11.5,128 C 18,126.5 25.5,130.5 28.5,146 C 29.5,160 30.5,176 30,190 C 24,193.5 16.5,196 11.5,198 C 12.5,176 12.5,150 11.5,128 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,125.5 L 10,124.5 C 11,130 11,135 10,139.5 L 1.5,140.5 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,143.5 L 10,142.5 C 11,148 11,153 10,157.5 L 1.5,158.5 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,161.5 L 10,160.5 C 11,166 11,171 10,175.5 L 1.5,176.5 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,179.5 L 10,178.5 C 10.5,188 8,198 1.5,206 Z' },
  { m: 'delts_front', a: 65, d: 'M 29,82 C 39,80 46.5,85 47.5,97 C 48,108 46,117 43,123 C 39.5,113 35.5,101 29.5,92 Z' },
  { m: 'delts_side', a: 80, d: 'M 45,84 C 51,88 53,99 52.5,114 C 50,106 47.5,95 43.5,88 Z' },
  { m: 'biceps', a: 88, d: 'M 41,124 C 47,128 50.5,140 49.5,154 C 48.5,160 45.5,162 42.5,160 C 40.5,150 39.5,136 41,124 Z' },
  { m: 'biceps', a: 85, d: 'M 51,128 C 54,138 54.5,150 53,160 C 51.5,154 51,142 50,134 Z' },
  { m: 'forearms', a: 80, d: 'M 53.5,160 C 57.5,172 58,188 55,204 C 52,196 50,182 49,166 Z' },
  { m: 'forearms', a: 85, d: 'M 43,166 C 49,174 51,190 50,206 C 49,216 47.5,224 46.5,229 C 44.5,218 42.5,200 42.5,186 Z' },
  { m: 'adductors', a: 65, d: 'M 3,208 C 8,212 13,222 14,236 C 13,250 10,260 6,266 C 4,250 3,230 3,208 Z' },
  { m: 'quads', a: 82, d: 'M 33,204 C 35,224 33,252 29,276 C 27,286 24.5,292 22.5,294 C 22.5,280 23,262 23,240 C 23,226 25,212 28,204 Z' },
  { m: 'quads', a: 88, d: 'M 24,201 C 26,220 24,246 20,272 C 18,282 16,288 14.5,290 C 13.5,280 13.5,262 14,240 C 15,222 17,208 20,200 Z' },
  { m: 'quads', a: 60, d: 'M 12.5,262 C 15.5,270 16.5,282 14.5,292 C 11.5,296 7.5,294 6.5,288 C 6.5,278 8.5,268 12.5,262 Z' },
  { m: 'calves', a: 88, d: 'M 8,306 C 12,314 13,330 11,346 C 9,350 7,348 7,342 C 6,330 6,316 8,306 Z' },
  { m: 'calves', a: 88, d: 'M 22,306 C 24.5,318 24.5,334 21.5,350 C 19.5,362 17.5,372 16.5,380 C 15.5,368 15.5,350 16.5,334 C 17.5,320 19.5,310 22,306 Z' },
];

const BACK: Shape[] = [
  { m: 'traps', a: -25, d: 'M 0,55 C 4,62 9,70 30,79.5 C 34.5,82 33,88 27,92 C 19,100 10,114 0,150 Z' },
  { m: 'upper_back', a: 15, d: 'M 26.5,94 C 31.5,96 35,104 35,112 C 31,116 22,116.5 14.5,112.5 C 18.5,104.5 22,98 26.5,94 Z' },
  { m: 'lats', a: -55, d: 'M 13.5,116.5 C 22,118.5 32,116.5 35.5,118 C 34.5,132 31,148 29,162 C 26,172 20,182 12.5,190 C 10.5,170 12,140 13.5,116.5 Z' },
  { m: 'lower_back', a: 90, d: 'M 1,146 C 6,150 8.5,164 8.5,180 C 8.5,192 6.5,200 3,206 L 1,206 Z' },
  { m: 'delts_rear', a: 70, d: 'M 30,81 C 40,79.5 46.5,85 47.5,97 C 48,108 46,117 43,123 C 39,113 34.5,101 28.5,91.5 Z' },
  { m: 'delts_side', a: 80, d: 'M 45,84 C 51,88 53,99 52.5,114 C 50,106 47.5,95 43.5,88 Z' },
  { m: 'triceps', a: 85, d: 'M 49.5,108 C 54,118 55,132 53.5,146 C 52.5,136 50.5,124 48,114 Z' },
  { m: 'triceps', a: 88, d: 'M 41,121 C 47,125 52,137 52,151 C 52,158 49,162 45,162 C 42,152 40,138 41,121 Z' },
  { m: 'forearms', a: 82, d: 'M 43,166 C 50,172 56,186 55,204 C 53,214 51,222 49,229 C 46,216 43,196 43,182 Z' },
  { m: 'forearms', a: 80, d: 'M 54,162 C 57.5,172 58,186 56.5,196 C 55,188 54,176 52,168 Z' },
  { m: 'glutes', a: -40, d: 'M 31,186 C 32,180 22,175.5 12.5,179.5 C 18,184 24.5,190 28.5,196.5 Z' },
  { m: 'glutes', a: -35, d: 'M 1.5,196 C 10,190 24,190 32.5,198 C 34.5,212 32.5,226 26.5,234 C 18,238.5 8,236.5 1.5,232 Z' },
  { m: 'adductors', a: 75, d: 'M 3,228 C 7,234 9,248 8,264 C 6,258 4,246 3,228 Z' },
  { m: 'hamstrings', a: 88, d: 'M 28.5,238 C 31.5,254 29.5,272 25.5,290 C 23.5,296 20.5,298 18.5,296 C 18.5,280 19.5,262 20.5,246 C 22.5,240 25.5,238 28.5,238 Z' },
  { m: 'hamstrings', a: 88, d: 'M 17.5,240 C 18.5,258 17.5,278 14.5,294 C 11.5,298 8.5,296 7.5,290 C 7.5,274 8.5,256 9.5,242 C 11.5,238 14.5,238 17.5,240 Z' },
  { m: 'calves', a: 88, d: 'M 24.5,304 C 28.5,314 28.5,330 24.5,344 C 21.5,350 18.5,350 17.5,344 C 16.5,330 17.5,316 19.5,306 Z' },
  { m: 'calves', a: 88, d: 'M 16,304 C 14,316 9,324 8,336 C 8,348 10,354 14,352 C 16,340 17,324 16,304 Z' },
  { m: 'calves', a: 90, d: 'M 22.5,350 C 22.5,362 20.5,374 17.5,384 C 14.5,376 11.5,366 10.5,356 C 14.5,358 18.5,358 22.5,350 Z' },
];

/** Líneas anatómicas decorativas (clavícula, rótula, escápula…). */
const FRONT_LINES = [
  'M 2,80.5 C 12,78 22,79.5 31,82',
  'M 9,50 C 7,58 4,66 2,72',
  'M 9,300 C 9,292 21,292 21,300 C 21,308 9,308 9,300 Z',
  'M 31,190 C 24,198 14,204 4,210',
];
const BACK_LINES = ['M 12,92 C 14,100 15,108 14,114', 'M 13,384 L 13,398', 'M 9,302 C 13,306 19,306 23,302'];
const FEMALE_FRONT_LINES = ['M 3,116 C 10,128 26,128 34,112'];

// ───────────────────────── Proporciones ─────────────────────────

/** Factor de anchura femenino según la altura (y) del cuerpo. */
const FEMALE_BODY: [number, number][] = [
  [0, 0.92],
  [80, 0.9],
  [110, 0.88],
  [156, 0.85],
  [196, 1.08],
  [250, 1.06],
  [300, 1.02],
  [412, 1],
];
const lerp = (pts: [number, number][], y: number) => {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (y <= pts[i][0]) {
      const [y0, v0] = pts[i - 1];
      const [y1, v1] = pts[i];
      return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
};

type Warp = (dx: number, y: number) => number;
const BUILD = 1.07; // figura atlética
const MALE: Warp = (dx) => dx * BUILD;
const FEMALE: Warp = (dx, y) => (dx > 37 ? dx * 0.9 : dx * lerp(FEMALE_BODY, y)) * BUILD;

/** Transforma una ruta escrita en (dx, y) a coordenadas reales del lado izquierdo. */
const toPath = (spec: string, warp: Warp) => {
  const tokens = spec.match(/[MCLZ]|-?\d*\.?\d+/g) ?? [];
  const out: string[] = [];
  let nums: number[] = [];
  const flush = () => {
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const dx = nums[i];
      const y = nums[i + 1];
      out.push(`${(100 - warp(dx, y)).toFixed(2)},${y}`);
    }
    nums = [];
  };
  for (const t of tokens) {
    if (/[MCLZ]/.test(t)) {
      flush();
      out.push(t);
    } else nums.push(Number(t));
  }
  flush();
  return out.join(' ');
};

const cache = new Map<string, string>();
const path = (spec: string, sex: 'male' | 'female') => {
  const k = sex + spec;
  let v = cache.get(k);
  if (!v) {
    v = toPath(spec, sex === 'female' ? FEMALE : MALE);
    cache.set(k, v);
  }
  return v;
};

const FOCUS_Y: Record<MuscleId, number> = {
  chest: 104, delts_front: 98, delts_side: 98, delts_rear: 98, biceps: 142, triceps: 140, forearms: 194, abs: 165, obliques: 160,
  traps: 92, lats: 150, upper_back: 104, lower_back: 176, glutes: 212, quads: 250, hamstrings: 266, adductors: 236, calves: 340,
};

export interface BodyMapProps {
  sex: 'male' | 'female';
  view: 'front' | 'back';
  fills?: Partial<Record<MuscleId, string>>;
  opacity?: Partial<Record<MuscleId, number>>;
  selected?: MuscleId | null;
  onSelect?: (m: MuscleId) => void;
  height?: number;
  baseFill?: string;
  /** Recorta la vista alrededor de un músculo (miniaturas). */
  focus?: MuscleId;
}

export const BodyMap = ({ sex, view, fills = {}, opacity = {}, selected, onSelect, height = 320, baseFill = 'var(--surface-3)', focus }: BodyMapProps) => {
  const shapes = view === 'front' ? FRONT : BACK;
  const id = `bm-${sex}-${view}`;
  const angles = [...new Set(shapes.map((s) => s.a))];
  const mirror = 'translate(200,0) scale(-1,1)';
  const sil = path(SILHOUETTE, sex);
  const lines = [...(view === 'front' ? FRONT_LINES : BACK_LINES), ...(view === 'front' && sex === 'female' ? FEMALE_FRONT_LINES : [])];
  const interactive = !!onSelect;

  const muscle = (s: Shape, key: string) => {
    const d = path(s.d, sex);
    const on = selected === s.m;
    return (
      <g key={key}>
        <path
          d={d}
          className="m"
          fill={fills[s.m] ?? baseFill}
          fillOpacity={opacity[s.m] ?? 1}
          stroke={on ? 'var(--text)' : 'rgba(0,0,0,.55)'}
          strokeWidth={on ? 1.4 : 0.7}
          strokeLinejoin="round"
          onClick={interactive ? () => onSelect!(s.m) : undefined}
          role={interactive ? 'button' : undefined}
          aria-label={interactive ? muscleById(s.m).name : undefined}
          tabIndex={interactive ? 0 : undefined}
          onKeyDown={interactive ? (e) => (e.key === 'Enter' || e.key === ' ') && onSelect!(s.m) : undefined}
        >
          <title>{muscleById(s.m).name}</title>
        </path>
        <path d={d} fill={`url(#${id}-f${s.a})`} pointerEvents="none" />
        <path d={d} fill={`url(#${id}-shade)`} pointerEvents="none" />
      </g>
    );
  };

  const half = (
    <>
      <path d={sil} fill="var(--body-fill)" stroke="var(--body-line)" strokeWidth="0.8" />
      <path d={sil} fill={`url(#${id}-skin)`} pointerEvents="none" />
      {shapes.map((s, i) => muscle(s, `m${i}`))}
      <g fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="0.7" strokeLinecap="round" pointerEvents="none">
        {lines.map((l, i) => (
          <path key={i} d={path(l, sex)} />
        ))}
      </g>
    </>
  );

  return (
    <svg
      className="body-map"
      viewBox={focus ? `20 ${FOCUS_Y[focus] - 80} 160 160` : '0 6 200 410'}
      height={height}
      style={{ maxWidth: '100%' }}
      aria-label={view === 'front' ? 'Vista frontal' : 'Vista trasera'}
    >
      <defs>
        {angles.map((a) => (
          <pattern key={a} id={`${id}-f${a}`} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform={`rotate(${a})`}>
            <line x1="0" y1="0" x2="0" y2="2.4" stroke="#000" strokeOpacity="0.22" strokeWidth="0.6" />
          </pattern>
        ))}
        <radialGradient id={`${id}-shade`} cx="0.38" cy="0.28" r="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id={`${id}-head`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </radialGradient>
      </defs>
      {/* Cabeza y cuello */}
      <rect x="90" y="44" width="20" height="20" rx="6" fill="var(--body-fill)" stroke="var(--body-line)" strokeWidth="0.8" />
      <ellipse cx="100" cy="35" rx={sex === 'female' ? 14.6 : 15.6} ry="19.5" fill="var(--body-fill)" stroke="var(--body-line)" strokeWidth="0.8" />
      <ellipse cx="100" cy="35" rx={sex === 'female' ? 14.6 : 15.6} ry="19.5" fill={`url(#${id}-head)`} />
      {view === 'back' && <path d="M 100,60 L 100,205" stroke="rgba(0,0,0,.4)" strokeWidth="0.8" strokeDasharray="2 2.5" />}
      {view === 'front' && <ellipse cx="100" cy="184" rx="1.6" ry="2.2" fill="rgba(0,0,0,.45)" />}
      {half}
      <g transform={mirror}>{half}</g>
    </svg>
  );
};

/** Colorea un ejercicio: primarios intensos, secundarios suaves. */
export const exerciseFills = (primary: MuscleId[], secondary: MuscleId[], color = 'var(--blue)') => {
  const fills: Partial<Record<MuscleId, string>> = {};
  const opacity: Partial<Record<MuscleId, number>> = {};
  for (const m of secondary) {
    fills[m] = color;
    opacity[m] = 0.45;
  }
  for (const m of primary) {
    fills[m] = color;
    opacity[m] = 1;
  }
  return { fills, opacity };
};
