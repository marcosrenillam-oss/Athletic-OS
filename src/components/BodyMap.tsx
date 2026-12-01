import type { MuscleId } from '@/domain/types';
import { muscleById } from '@/data/catalog';

/**
 * Mapa anatómico estilizado (vista frontal y trasera), con proporciones
 * masculinas o femeninas. Los músculos se dibujan en el lado izquierdo y se
 * reflejan; los centrales se dibujan una vez.
 */

type Shape = { m: MuscleId; d: string; mid?: boolean };

interface Dims {
  sh: number; // semiancho de hombros
  waist: number;
  hip: number;
}

const DIMS: Record<'male' | 'female', Dims> = {
  male: { sh: 46, waist: 27, hip: 31 },
  female: { sh: 40, waist: 24, hip: 35 },
};

const X = (dx: number) => 100 - dx; // lado izquierdo de la figura (derecha del espectador)

const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0) =>
  `M${cx - rx},${cy} a${rx},${ry} ${rot} 1,0 ${rx * 2},0 a${rx},${ry} ${rot} 1,0 ${-rx * 2},0Z`;

const silhouette = ({ sh, waist, hip }: Dims) => {
  const half = [
    `M100,62`,
    `L${X(9)},62`,
    `Q${X(sh - 8)},64 ${X(sh - 2)},74`,
    `Q${X(sh + 4)},80 ${X(sh + 6)},94`,
    // brazo exterior
    `L${X(sh + 12)},150 L${X(sh + 15)},212`,
    `Q${X(sh + 18)},228 ${X(sh + 11)},236`,
    `Q${X(sh + 3)},236 ${X(sh + 3)},222`,
    `L${X(sh - 1)},158 L${X(sh - 7)},112`,
    // tronco
    `L${X(waist)},158`,
    `Q${X(hip + 2)},180 ${X(hip)},200`,
    // pierna exterior
    `L${X(hip - 3)},286 Q${X(hip - 4)},300 ${X(hip - 7)},330 L${X(hip - 11)},384`,
    `Q${X(hip - 6)},398 ${X(hip - 16)},400 L${X(7)},400`,
    `L${X(8)},380 L${X(8)},300 L${X(5)},214 L100,212Z`,
  ].join(' ');
  return half;
};

const frontShapes = ({ sh, waist, hip }: Dims, female: boolean): Shape[] => [
  { m: 'traps', d: `M${X(9)},61 L${X(sh - 9)},69 L${X(13)},71Z` },
  { m: 'delts_front', d: ell(X(sh - 8), 86, 8.5, 13) },
  { m: 'delts_side', d: ell(X(sh + 1), 89, 4.5, 12) },
  {
    m: 'chest',
    d: female
      ? `M${X(2)},76 L${X(sh - 15)},77 Q${X(sh - 12)},96 ${X(sh - 19)},106 Q${X(12)},114 ${X(2)},108Z`
      : `M${X(2)},75 L${X(sh - 15)},76 Q${X(sh - 13)},94 ${X(sh - 20)},104 Q${X(12)},110 ${X(2)},106Z`,
  },
  { m: 'biceps', d: ell(X(sh + 2.5), 122, 6, 17) },
  { m: 'forearms', d: ell(X(sh + 8.5), 182, 5, 21) },
  { m: 'obliques', d: `M${X(13)},116 L${X(sh - 13)},114 L${X(waist + 1)},158 Q${X(hip - 6)},176 ${X(13)},182Z` },
  { m: 'quads', d: ell(X((hip + 5) / 2 + 2), 244, (hip - 9) / 2, 38) },
  { m: 'adductors', d: ell(X(8), 226, 3.8, 18) },
  { m: 'calves', d: ell(X(hip - 13), 326, 6, 25) },
  { m: 'abs', d: `M90,114 h20 a4,4 0 0 1 4,4 v52 a10,10 0 0 1 -10,10 h-8 a10,10 0 0 1 -10,-10 v-52 a4,4 0 0 1 4,-4Z`, mid: true },
];

const backShapes = ({ sh, waist, hip }: Dims): Shape[] => [
  { m: 'traps', d: `M100,56 L${X(sh - 9)},73 L${X(9)},90 L100,122 L${100 + 9},90 L${100 + sh - 9},73Z`, mid: true },
  { m: 'delts_rear', d: ell(X(sh - 7), 87, 8.5, 12.5) },
  { m: 'delts_side', d: ell(X(sh + 1), 89, 4.5, 12) },
  { m: 'upper_back', d: ell(X(sh - 20), 100, 8, 9) },
  { m: 'lats', d: `M${X(10)},108 L${X(sh - 13)},106 Q${X(sh - 12)},124 ${X(waist)},150 L${X(11)},168Z` },
  { m: 'triceps', d: ell(X(sh + 2.5), 122, 6.5, 18) },
  { m: 'forearms', d: ell(X(sh + 8.5), 182, 5, 21) },
  { m: 'lower_back', d: ell(X(5.5), 150, 4.5, 24) },
  { m: 'glutes', d: ell(X(hip / 2 + 1), 198, hip / 2 - 1, 17) },
  { m: 'hamstrings', d: ell(X((hip + 5) / 2 + 1), 252, (hip - 10) / 2, 33) },
  { m: 'calves', d: ell(X((hip + 2) / 2), 320, 8.5, 26) },
];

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

const FOCUS_Y: Record<MuscleId, number> = {
  chest: 92, delts_front: 88, delts_side: 88, delts_rear: 88, biceps: 120, triceps: 120, forearms: 178, abs: 146, obliques: 146,
  traps: 88, lats: 132, upper_back: 100, lower_back: 150, glutes: 198, quads: 244, hamstrings: 250, adductors: 228, calves: 320,
};

export const BodyMap = ({ sex, view, fills = {}, opacity = {}, selected, onSelect, height = 320, baseFill = 'var(--surface-3)', focus }: BodyMapProps) => {
  const dims = DIMS[sex];
  const shapes = view === 'front' ? frontShapes(dims, sex === 'female') : backShapes(dims);
  const mirror = 'translate(200,0) scale(-1,1)';
  const render = (s: Shape, key: string) => {
    const interactive = !!onSelect;
    return [
      <path
        key={key}
        d={s.d}
        className="m"
        fill={fills[s.m] ?? baseFill}
        fillOpacity={opacity[s.m] ?? 1}
        stroke={selected === s.m ? 'var(--text)' : 'var(--bg)'}
        strokeWidth={selected === s.m ? 1.6 : 1.1}
        onClick={interactive ? () => onSelect!(s.m) : undefined}
        role={interactive ? 'button' : undefined}
        aria-label={interactive ? muscleById(s.m).name : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={interactive ? (e) => (e.key === 'Enter' || e.key === ' ') && onSelect!(s.m) : undefined}
      >
        <title>{muscleById(s.m).name}</title>
      </path>,
      <path key={`${key}s`} d={s.d} fill={`url(#${shadeId})`} pointerEvents="none" />,
    ];
  };
  const sil = silhouette(dims);
  const shadeId = `bm-shade-${sex}-${view}`;
  return (
    <svg className="body-map" viewBox={focus ? `20 ${FOCUS_Y[focus] - 80} 160 160` : '0 0 200 410'} height={height} style={{ maxWidth: '100%' }} aria-label={view === 'front' ? 'Vista frontal' : 'Vista trasera'}>
      <defs>
        <radialGradient id={shadeId} cx="0.35" cy="0.25" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
        <linearGradient id={`${shadeId}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.10" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.10" />
        </linearGradient>
      </defs>
      <g fill="var(--body-fill)" stroke="var(--body-line)" strokeWidth="0.8">
        <circle cx="100" cy="33" r={sex === 'female' ? 17.5 : 18.5} />
        <rect x="92" y="46" width="16" height="18" rx="5" />
        <path d={sil} />
        <path d={sil} transform={mirror} />
      </g>
      <g fill={`url(#${shadeId}-body)`} pointerEvents="none">
        <path d={sil} />
        <path d={sil} transform={mirror} />
      </g>
      {shapes.filter((s) => s.mid).map((s, i) => render(s, `mid${i}`))}
      {shapes.filter((s) => !s.mid).map((s, i) => render(s, `l${i}`))}
      <g transform={mirror}>{shapes.filter((s) => !s.mid).map((s, i) => render(s, `r${i}`))}</g>
      {view === 'front' && (
        <g stroke="var(--bg)" strokeWidth="1" opacity="0.6" pointerEvents="none">
          <line x1="100" y1="116" x2="100" y2="178" />
          <line x1="88" y1="132" x2="112" y2="132" />
          <line x1="88" y1="150" x2="112" y2="150" />
        </g>
      )}
    </svg>
  );
};

/** Colorea un ejercicio: primarios intensos, secundarios suaves. */
export const exerciseFills = (primary: MuscleId[], secondary: MuscleId[], color = 'var(--blue)') => {
  const fills: Partial<Record<MuscleId, string>> = {};
  const opacity: Partial<Record<MuscleId, number>> = {};
  for (const m of secondary) {
    fills[m] = color;
    opacity[m] = 0.4;
  }
  for (const m of primary) {
    fills[m] = color;
    opacity[m] = 1;
  }
  return { fills, opacity };
};
