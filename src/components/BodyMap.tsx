import { useState } from 'react';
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
  only?: 'male' | 'female'; // forma propia de un sexo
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
  { m: 'chest', a: 8, d: 'M 1,85.5 C 10,82.5 21,82.5 29,84.5 C 33.5,91 36.5,103 36,112 C 30,121.5 16,125.5 1,122 Z', only: 'male' },
  { m: 'chest', a: 10, only: 'female', d: 'M 1.2,86 C 10,83.5 21,83.5 28.5,85.5 C 33,90 35.5,97 35.8,104 C 37,115 33,126.5 23.5,129.5 C 15,131.5 7.5,128 3.2,121 C 2,116 1.8,110 2.2,104 Z' },
  { m: 'obliques', a: 30, d: 'M 34,117 L 27.5,121 L 33,124.5 Z', only: 'male' },
  { m: 'obliques', a: 30, d: 'M 32.5,127 L 26,131 L 31,134 Z', only: 'male' },
  { m: 'obliques', a: 30, d: 'M 30.5,136.5 L 25,140 L 29.5,143.5 Z', only: 'male' },
  { m: 'obliques', a: 55, d: 'M 11.5,128 C 18,126.5 25.5,130.5 28.5,146 C 29.5,160 30.5,176 30,190 C 24,193.5 16.5,196 11.5,198 C 12.5,176 12.5,150 11.5,128 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,125.5 L 10,124.5 C 11,130 11,135 10,139.5 L 1.5,140.5 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,143.5 L 10,142.5 C 11,148 11,153 10,157.5 L 1.5,158.5 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,161.5 L 10,160.5 C 11,166 11,171 10,175.5 L 1.5,176.5 Z' },
  { m: 'abs', a: 90, d: 'M 1.5,179.5 L 10,178.5 C 10.5,188 8,198 1.5,206 Z' },
  { m: 'delts_front', a: 65, d: 'M 29,82 C 39,80 46.5,85 47.5,97 C 48,108 46,117 43,123 C 39.5,113 35.5,101 29.5,92 Z' },
  { m: 'delts_side', a: 80, d: 'M 45,84 C 51,88 53,99 52.5,114 C 50,106 47.5,95 43.5,88 Z' },
  { m: 'biceps', a: 88, d: 'M 39.6,121 C 44,117.5 49.5,121 51.2,132 C 52.6,143 51.6,154 48.6,160.5 C 46.6,163.5 43.2,163.6 41.6,160.6 C 39.6,150 38.9,134 39.6,121 Z' },
  { m: 'triceps', a: 86, d: 'M 52.4,114 C 55,124 55.9,140 55.6,156 C 54.6,151 53.6,145 52.8,139 C 53.2,131 53.1,122 52.4,114 Z' },
  { m: 'forearms', a: 80, d: 'M 49.6,161.5 C 54,160 57.6,166 58.6,178 C 59.1,192 57.1,206 54.6,220 C 53.1,213 51.6,200 50.6,188 C 49.6,178 49.1,169 49.6,161.5 Z' },
  { m: 'forearms', a: 86, d: 'M 42,166 C 45,163.5 48.4,164.5 49.8,170 C 51.4,184 52.4,202 52.9,218 C 52.4,226 50,231 47.2,232 C 45.2,224 43.2,210 42.2,196 C 41.6,186 41.6,176 42,166 Z' },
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
  { m: 'triceps', a: 84, d: 'M 49.2,110 C 53.6,116 55.6,128 55.6,142 C 55.4,148 54.6,153 53.4,157 C 52.6,146 51.2,132 48,121 Z' },
  { m: 'triceps', a: 88, d: 'M 39.8,121 C 44.4,117.5 48.6,120 50.8,130 C 52.8,140 53,151 51.6,158 C 49.6,162.5 44.6,163.6 41.8,160.6 C 39.8,150 39.1,134 39.8,121 Z' },
  { m: 'forearms', a: 82, d: 'M 42,166 C 46,162.5 51,164 53.2,172 C 55.6,184 55.2,200 53.6,214 C 52.6,222 50.6,228 48.2,232 C 45.6,222 43.2,206 42.4,192 C 41.8,182 41.6,174 42,166 Z' },
  { m: 'forearms', a: 80, d: 'M 53.6,160.5 C 57.4,166 58.8,178 58.6,192 C 58.2,202 57,210 55.4,218 C 55.8,204 55.6,190 54.4,178 C 54.2,172 53.8,166 53.6,160.5 Z' },
  { m: 'glutes', a: -40, d: 'M 31,186 C 32,180 22,175.5 12.5,179.5 C 18,184 24.5,190 28.5,196.5 Z' },
  { m: 'glutes', a: -35, d: 'M 1.5,196 C 10,190 24,190 32.5,198 C 34.5,212 32.5,226 26.5,234 C 18,238.5 8,236.5 1.5,232 Z' },
  { m: 'adductors', a: 75, d: 'M 3,228 C 7,234 9,248 8,264 C 6,258 4,246 3,228 Z' },
  { m: 'hamstrings', a: 88, d: 'M 28.5,238 C 31.5,254 29.5,272 25.5,290 C 23.5,296 20.5,298 18.5,296 C 18.5,280 19.5,262 20.5,246 C 22.5,240 25.5,238 28.5,238 Z' },
  { m: 'hamstrings', a: 88, d: 'M 17.5,240 C 18.5,258 17.5,278 14.5,294 C 11.5,298 8.5,296 7.5,290 C 7.5,274 8.5,256 9.5,242 C 11.5,238 14.5,238 17.5,240 Z' },
  { m: 'calves', a: 88, d: 'M 24.5,304 C 28.5,314 28.5,330 24.5,344 C 21.5,350 18.5,350 17.5,344 C 16.5,330 17.5,316 19.5,306 Z' },
  { m: 'calves', a: 88, d: 'M 16,304 C 14,316 9,324 8,336 C 8,348 10,354 14,352 C 16,340 17,324 16,304 Z' },
  { m: 'calves', a: 90, d: 'M 22.5,350 C 22.5,362 20.5,374 17.5,384 C 14.5,376 11.5,366 10.5,356 C 14.5,358 18.5,358 22.5,350 Z' },
];

/** Tejido sin seguimiento (tibial, rodilla…): da continuidad a la figura. */
const FRONT_REST = [
  'M 31.2,186 C 34,194 34.6,204 33.2,213 C 30.2,209 27.4,205 25.4,200 C 27.4,196 29.4,191 31.2,186 Z',
  'M 15,304 C 17,318 16.5,338 14.5,356 C 13.5,368 12.5,380 12,390 C 11,380 10.8,362 11.2,344 C 11.6,326 12.8,312 15,304 Z',
  'M 42,160 C 45.5,160 49,161 52.5,160 C 52,164 50.5,166 48.5,167 C 46,166 44,164 42,160 Z',
];
/** Sartorio: cruza el muslo por encima del cuádriceps. */
const FRONT_OVER = ['M 27.4,199.5 C 24.4,214 18.6,236 13.6,256 C 10.6,270 9,284 8.6,298 L 6.8,296.5 C 7,280 8.2,266 10.8,252 C 14.8,234 20.4,214 25.4,198.6 Z'];
const BACK_REST = ['M 10,296 C 13,292 20,292 24,297 C 21,301 13,301 10,296 Z', 'M 12.5,384 C 14,390 14.5,396 14,402 L 11.5,402 C 11,396 11.3,390 12.5,384 Z'];

/** Líneas anatómicas decorativas (clavícula, rótula, escápula…). */
const FRONT_LINES = [
  'M 2,80.5 C 12,78 22,79.5 31,82',
  'M 9,50 C 7,58 4,66 2,72',
  'M 9,300 C 9,292 21,292 21,300 C 21,308 9,308 9,300 Z',
  'M 31,190 C 24,198 14,204 4,210',
];
const BACK_LINES = ['M 12,92 C 14,100 15,108 14,114', 'M 13,384 L 13,398', 'M 9,302 C 13,306 19,306 23,302'];
const FEMALE_FRONT_LINES = ['M 4.5,121.5 C 9,129.5 21,133 30.5,126.5', 'M 3,96 C 2.4,104 2.4,112 3.2,120'];
const FEMALE_BACK_LINES = ['M 3,232 C 10,238 22,238 29,232'];

// ───────────────────────── Cabeza, cuello y pelo ─────────────────────────

const HEAD = 'M 0,12.5 C 9.5,12.5 15.8,19 15.8,30 C 15.8,35 15.4,39.5 14.6,43 C 13.6,48.5 10.8,53.5 6.5,56.5 C 4.5,58 2.4,58.6 0,58.6 Z';
const EAR = 'M 15.2,33 C 17.4,32.2 18.3,34.5 17.9,38 C 17.6,40.8 16.4,42.6 14.9,42.2 Z';
const NECK = 'M 0,46 L 8.6,46 C 8.6,53 9,59 10.4,64.5 L 0,67 Z';
const NECK_LINES = ['M 7.6,52 C 6.4,57.5 4.2,62.5 1.6,66.5'];
const HAIR: Record<'male' | 'female', { front: string; back: string }> = {
  male: {
    front: 'M 0,11.6 C 10,11.6 16.6,18 16.4,27 C 15.2,23.5 13,21 10,20.2 C 6.5,19.4 3,19.6 0,20 Z',
    back: 'M 0,11.6 C 10,11.6 16.6,18 16.5,29 C 16.6,35 16,40.5 14.2,44.5 C 10.5,46.4 5,46.8 0,46.6 Z',
  },
  female: {
    front: 'M 0,10.8 C 10.6,10.8 17.6,17.5 17.6,29.5 C 17.6,36 17.2,41 16.2,45 C 15.4,38.5 14.6,32 13.2,27.5 C 11.4,22.8 6.5,21.2 0,21.8 Z',
    back: 'M 0,10.8 C 10.6,10.8 17.6,17.5 17.6,29.5 C 17.6,36.5 17,42.5 15,47.5 C 11,50.5 5,51 0,50.8 Z',
  },
};

// ───────────────────────── Proporciones por sexo ─────────────────────────
// Cada sexo tiene su propia constitución: anchura del tronco a cada altura,
// grosor de brazos y piernas medido desde su propio eje (no solo "más ancho").

type Table = [number, number][];
const lerp = (pts: Table, y: number) => {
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
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const ARM_AXIS: Table = [[80, 42], [110, 45], [160, 47.5], [230, 50], [270, 50]];
const LEG_AXIS: Table = [[196, 17], [250, 18], [300, 15], [350, 14.5], [412, 11]];

interface Build {
  torso: Table; // anchura del tronco según la altura
  arm: number; // grosor del brazo
  leg: Table; // grosor de la pierna según la altura
}
const BUILDS: Record<'male' | 'female', Build> = {
  // Hombre: hombros anchos, cuello grueso, espalda en V, brazos y muslos potentes
  male: {
    torso: [[0, 1.03], [45, 1.03], [54, 1.28], [64, 1.24], [80, 1.15], [110, 1.11], [156, 1.0], [196, 1.0], [216, 0.98]],
    arm: 1.15,
    leg: [[196, 1.04], [300, 1.02], [412, 1.0]],
  },
  // Mujer: más fina; hombros estrechos, cintura marcada, cadera, brazos y piernas finos
  female: {
    torso: [[0, 0.95], [45, 0.95], [54, 0.82], [64, 0.84], [80, 0.88], [108, 0.9], [128, 0.86], [152, 0.79], [178, 0.92], [200, 1.06], [216, 1.08]],
    arm: 0.78,
    leg: [[196, 0.98], [260, 0.9], [300, 0.82], [340, 0.84], [412, 0.8]],
  },
};

type Warp = (dx: number, y: number) => number;
const makeWarp = (b: Build): Warp => {
  const shoulder = lerp(b.torso, 84);
  const hip = lerp(b.torso, 216);
  return (dx, y) => {
    const torso = dx * lerp(b.torso, y);
    const wA = smooth(32, 40, dx) * smooth(70, 84, y);
    const ax = lerp(ARM_AXIS, y);
    const arm = ax * shoulder + (dx - ax) * b.arm;
    const wL = smooth(194, 222, y) * (1 - smooth(36, 41, dx));
    const lx = lerp(LEG_AXIS, y);
    const leg = lx * hip + (dx - lx) * lerp(b.leg, y);
    let v = torso + (arm - torso) * wA;
    v = v + (leg - v) * wL * (1 - wA);
    return v;
  };
};
const WARPS = { male: makeWarp(BUILDS.male), female: makeWarp(BUILDS.female) };

/** Transforma una ruta escrita en (dx, y) a coordenadas reales del lado izquierdo. */
const toPath = (spec: string, warp: Warp) => {
  const tokens = spec.match(/[MCLZ]|-?\d*\.?\d+/g) ?? [];
  const out: string[] = [];
  let nums: number[] = [];
  const flush = () => {
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const dx = nums[i];
      const y = nums[i + 1];
      out.push(`${(100 - (dx === 0 ? -0.4 : warp(dx, y))).toFixed(2)},${y}`);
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
    v = toPath(spec, WARPS[sex]);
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

let uidN = 0;

export const BodyMap = ({ sex, view, fills = {}, opacity = {}, selected, onSelect, height = 320, baseFill = 'var(--muscle-rest)', focus }: BodyMapProps) => {
  const shapes = (view === 'front' ? FRONT : BACK).filter((s) => !s.only || s.only === sex);
  const [n] = useState(() => ++uidN);
  const id = `bm${n}`;
  const angles = [...new Set(shapes.map((s) => s.a))];
  const mirror = 'translate(200,0) scale(-1,1)';
  const P = (spec: string) => path(spec, sex);
  /** Contorno sin el tramo de cierre sobre el eje (evita una raya en el centro). */
  const O = (spec: string) => P(spec).replace(/\s*Z\s*$/, '');
  const lines = [...(view === 'front' ? FRONT_LINES : BACK_LINES), ...(sex === 'female' ? (view === 'front' ? FEMALE_FRONT_LINES : FEMALE_BACK_LINES) : [])];
  const rest = view === 'front' ? FRONT_REST : BACK_REST;
  const interactive = !!onSelect;
  const glow = !focus && height >= 160;
  const hair = HAIR[sex][view];

  const muscle = (s: Shape, key: string) => {
    const d = P(s.d);
    const on = selected === s.m;
    const colored = !!fills[s.m];
    return (
      <g key={key}>
        <path
          d={d}
          className="m"
          fill={fills[s.m] ?? baseFill}
          fillOpacity={opacity[s.m] ?? 1}
          stroke={on ? 'var(--text)' : 'var(--muscle-gap)'}
          strokeWidth={on ? 1.5 : 0.75}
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
        <path d={d} fill={`url(#${id}-${colored ? 'lit' : 'shade'})`} pointerEvents="none" />
      </g>
    );
  };

  const head = (
    <>
      <path d={P(NECK)} fill="var(--body-fill)" />
      {view === 'front' && <path d={P(EAR)} fill="var(--body-fill)" stroke="var(--body-line)" strokeWidth="0.6" />}
      <path d={P(HEAD)} fill="var(--body-fill)" />
      <path d={O(HEAD)} fill="none" stroke="var(--body-line)" strokeWidth="0.7" />
      <path d={P(HEAD)} fill={`url(#${id}-head)`} />
      <path d={P(hair)} fill="var(--body-hair)" />
      <path d={P(hair)} fill={`url(#${id}-hair)`} />
    </>
  );

  const half = (
    <>
      {head}
      <path d={P(SILHOUETTE)} fill="var(--body-fill)" />
      <path d={O(SILHOUETTE)} fill="none" stroke="var(--body-line)" strokeWidth="0.8" strokeLinejoin="round" />
      <path d={P(SILHOUETTE)} fill={`url(#${id}-skin)`} pointerEvents="none" />
      {rest.map((r, i) => (
        <path key={i} d={P(r)} fill={baseFill} stroke="var(--muscle-gap)" strokeWidth="0.6" pointerEvents="none" />
      ))}
      {shapes.map((s, i) => muscle(s, `m${i}`))}
      {view === 'front' &&
        FRONT_OVER.map((r, i) => (
          <g key={i} pointerEvents="none">
            <path d={P(r)} fill={baseFill} stroke="var(--muscle-gap)" strokeWidth="0.6" />
            <path d={P(r)} fill={`url(#${id}-shade)`} />
          </g>
        ))}
      <g fill="none" stroke="var(--muscle-gap)" strokeWidth="0.75" strokeLinecap="round" pointerEvents="none">
        {(view === 'front' ? NECK_LINES : []).concat(lines).map((l, i) => (
          <path key={i} d={P(l)} />
        ))}
      </g>
    </>
  );

  const glowHalf = (
    <>
      {shapes.filter((s) => fills[s.m]).map((s, i) => (
        <path key={i} d={P(s.d)} fill={fills[s.m]} fillOpacity={(opacity[s.m] ?? 1) * 0.9} />
      ))}
    </>
  );

  return (
    <svg
      className="body-map"
      viewBox={focus ? `20 ${FOCUS_Y[focus] - 80} 160 160` : '0 0 200 420'}
      height={height}
      style={{ maxWidth: '100%' }}
      aria-label={view === 'front' ? 'Vista frontal' : 'Vista trasera'}
    >
      <defs>
        {angles.map((a) => (
          <pattern key={a} id={`${id}-f${a}`} width="1.9" height="1.9" patternUnits="userSpaceOnUse" patternTransform={`rotate(${a})`}>
            <line x1="0" y1="0" x2="0" y2="1.9" stroke="#000" strokeOpacity="0.1" strokeWidth="0.5" />
          </pattern>
        ))}
        <radialGradient id={`${id}-shade`} cx="0.4" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </radialGradient>
        <radialGradient id={`${id}-lit`} cx="0.4" cy="0.28" r="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.38" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.42" />
        </radialGradient>
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.3" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="1" stopColor="#000" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id={`${id}-head`} cx="0.42" cy="0.4" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </radialGradient>
        <linearGradient id={`${id}-hair`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={`${id}-ground`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.5" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        {glow && (
          <filter id={`${id}-glow`} x="-20%" y="-10%" width="140%" height="120%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        )}
      </defs>
      {glow && <ellipse cx="100" cy="413" rx="46" ry="5" fill={`url(#${id}-ground)`} />}
      {sex === 'female' && (
        <>
          <circle cx="100" cy={view === 'front' ? 11 : 14} r={view === 'front' ? 6.6 : 7.6} fill="var(--body-hair)" />
          <circle cx="100" cy={view === 'front' ? 11 : 14} r={view === 'front' ? 6.6 : 7.6} fill={`url(#${id}-hair)`} />
        </>
      )}
      {glow && (
        <g filter={`url(#${id}-glow)`} pointerEvents="none" style={{ opacity: 'var(--muscle-glow)' }}>
          {glowHalf}
          <g transform={mirror}>{glowHalf}</g>
        </g>
      )}
      {half}
      <g transform={mirror}>{half}</g>
      {view === 'back' && <path d="M 100,62 L 100,204" stroke="var(--muscle-gap)" strokeWidth="0.9" pointerEvents="none" />}
      {view === 'front' && <ellipse cx="100" cy="184" rx="1.5" ry="2.1" fill="var(--muscle-gap)" />}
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
