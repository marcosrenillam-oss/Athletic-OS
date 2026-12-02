import { useState } from 'react';
import type { MuscleRankId } from '@/domain/types';
import { MUSCLE_RANK_NAMES } from '@/data/catalog';
import { useStore } from '@/store/store';

/**
 * Insignia de nivel muscular. Cada nivel tiene una forma propia (no solo otro color):
 *  Novato: círculo · Principiante: hexágono · Intermedio: escudo · Avanzado: escudo con estrella
 *  Experto: gema · Élite: escudo coronado con alas.
 */

const SHIELD = 'M 50,6 L 86,18 L 86,52 C 86,74 70,88 50,96 C 30,88 14,74 14,52 L 14,18 Z';
const HEX = 'M 50,6 L 88,28 L 88,72 L 50,94 L 12,72 L 12,28 Z';
const GEM = 'M 50,4 L 90,40 L 50,96 L 10,40 Z';
const STAR = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
};
const CHEVRON = (y: number) => `M 34,${y} L 50,${y + 9} L 66,${y}`;

let n = 0;

export const TierBadge = ({ rank, sub, size = 44, title }: { rank: MuscleRankId; sub?: string; size?: number; title?: string }) => {
  const colors = useStore((s) => s.settings.rankColors);
  const [id] = useState(() => `tb${++n}`);
  const c = colors[rank] ?? colors.none;
  const light = `color-mix(in srgb, ${c} 55%, #ffffff)`;
  const dark = `color-mix(in srgb, ${c} 55%, #000000)`;
  const ink = rank === 'intermediate' || rank === 'advanced' ? '#1b1d22' : '#ffffff';
  const fill = `url(#${id}-g)`;
  const showSub = !!sub && size >= 34;
  const subY = rank === 'elite' ? 78 : rank === 'expert' ? 64 : 76;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={title ?? MUSCLE_RANK_NAMES[rank]} style={{ flexShrink: 0, overflow: 'visible' }}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={c} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {rank === 'elite' && (
          <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={c} stopOpacity="0.55" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      {rank === 'none' && (
        <>
          <circle cx="50" cy="50" r="40" fill="none" stroke={c} strokeWidth="5" strokeDasharray="9 7" />
          <text x="50" y="62" textAnchor="middle" fontSize="36" fontWeight="800" fill={c}>?</text>
        </>
      )}

      {rank === 'novice' && (
        <>
          <circle cx="50" cy="50" r="42" fill={fill} stroke={dark} strokeWidth="3" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d={CHEVRON(30)} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {rank === 'beginner' && (
        <>
          <path d={HEX} fill={fill} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
          <path d="M 50,16 L 79,33 L 79,67 L 50,84 L 21,67 L 21,33 Z" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d={CHEVRON(26)} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d={CHEVRON(42)} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {rank === 'intermediate' && (
        <>
          <path d={SHIELD} fill={fill} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
          <path d="M 50,15 L 77,24 L 77,52 C 77,68 66,79 50,86 C 34,79 23,68 23,52 L 23,24 Z" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="2.5" />
          {[22, 36, 50].map((y) => (
            <path key={y} d={CHEVRON(y)} fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </>
      )}

      {rank === 'advanced' && (
        <>
          <path d={SHIELD} fill={fill} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
          <path d="M 50,15 L 77,24 L 77,52 C 77,68 66,79 50,86 C 34,79 23,68 23,52 L 23,24 Z" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.5" />
          <path d={STAR(50, 44, 22)} fill={ink} />
        </>
      )}

      {rank === 'expert' && (
        <>
          <path d={GEM} fill={fill} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
          <path d="M 10,40 L 90,40 M 30,40 L 50,4 L 70,40 M 30,40 L 50,96 L 70,40" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.2" strokeLinejoin="round" />
          <path d={STAR(50, 30, 9)} fill="#fff" />
        </>
      )}

      {rank === 'elite' && (
        <>
          <circle cx="50" cy="52" r="50" fill={`url(#${id}-glow)`} />
          {/* alas */}
          <path d="M 16,30 C 2,34 -6,48 -2,62 C 6,56 12,54 18,56 C 10,62 8,70 10,78 C 18,70 24,66 28,66 Z" fill={fill} stroke={dark} strokeWidth="2" />
          <path d="M 84,30 C 98,34 106,48 102,62 C 94,56 88,54 82,56 C 90,62 92,70 90,78 C 82,70 76,66 72,66 Z" fill={fill} stroke={dark} strokeWidth="2" />
          <path d="M 50,14 L 84,25 L 84,56 C 84,76 69,89 50,97 C 31,89 16,76 16,56 L 16,25 Z" fill={fill} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
          {/* corona */}
          <path d="M 30,18 L 34,2 L 42,12 L 50,-2 L 58,12 L 66,2 L 70,18 Z" fill="#ffd76a" stroke="#a87a12" strokeWidth="2" strokeLinejoin="round" />
          <path d={STAR(50, 46, 16)} fill="#fff" />
        </>
      )}

      {rank !== 'none' && <path d={rank === 'novice' ? 'M 8,50 A 42,42 0 0 1 92,50 Z' : rank === 'beginner' ? 'M 12,28 L 50,6 L 88,28 L 88,50 L 12,50 Z' : rank === 'expert' ? 'M 10,40 L 50,4 L 90,40 Z' : rank === 'elite' ? 'M 16,25 L 50,14 L 84,25 L 84,48 L 16,48 Z' : 'M 14,18 L 50,6 L 86,18 L 86,46 L 14,46 Z'} fill={`url(#${id}-s)`} pointerEvents="none" />}

      {showSub && rank !== 'none' && (
        <text x="50" y={subY} textAnchor="middle" fontSize="17" fontWeight="800" fill={ink} fontFamily="var(--font-display)" letterSpacing="1">
          {sub}
        </text>
      )}
    </svg>
  );
};
