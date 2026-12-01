import { useState, type ReactNode } from 'react';
import type { SportId } from '@/domain/types';
import type { RankDef } from '@/engine/xp';
import { BodyMap } from './BodyMap';

/**
 * Ilustraciones vectoriales de la marca. Se empaquetan con la app (sin
 * descargas) para que todo funcione sin conexión. Cada hueco de "foto" admite
 * en el futuro una imagen real sin cambiar el diseño.
 */

let uid = 0;
const nid = (p: string) => `${p}${uid++}`;

// ───────────────────────── Insignia de rango ─────────────────────────

const RANK_METAL: Record<RankDef['id'], [string, string, string]> = {
  rookie: ['#cfe0ff', '#5b86d6', '#253d6e'],
  intermediate: ['#d9fbff', '#38bccf', '#145561'],
  advanced: ['#ecdcff', '#9a63e8', '#43206e'],
  expert: ['#ffd2b3', '#d0743a', '#5e2a0e'],
  elite: ['#fff1b8', '#e9b53a', '#7a4f06'],
  top: ['#ffffff', '#c7d0dc', '#5d6675'],
  legend: ['#ffb199', '#c0262d', '#1a0608'],
};

export const RankBadge = ({ rank, size = 88, wings = false }: { rank: RankDef['id']; size?: number; wings?: boolean }) => {
  const [hi, mid, lo] = RANK_METAL[rank];
  const g = nid('rb');
  const w = wings ? 1.6 : 1;
  return (
    <svg width={size * w} height={size} viewBox={wings ? '-48 -12 256 172' : '0 -12 160 172'} aria-hidden>
      <defs>
        <linearGradient id={`${g}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
        <linearGradient id={`${g}i`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2d35" />
          <stop offset="1" stopColor="#0c0d10" />
        </linearGradient>
        <radialGradient id={`${g}glow`} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor={mid} stopOpacity="0.45" />
          <stop offset="1" stopColor={mid} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="76" r="78" fill={`url(#${g}glow)`} />
      {wings &&
        [1, -1].map((dir) => (
          <g key={dir} transform={dir === -1 ? 'translate(160,0) scale(-1,1)' : undefined}>
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M34 ${52 + i * 16} C ${10 - i * 6} ${46 + i * 16}, ${-18 - i * 4} ${58 + i * 18}, ${-30 + i * 6} ${86 + i * 14} C ${-4} ${78 + i * 12}, ${18} ${76 + i * 12}, 34 ${70 + i * 14} Z`}
                fill={`url(#${g}m)`}
                opacity={1 - i * 0.12}
                stroke={lo}
                strokeWidth="1"
              />
            ))}
          </g>
        ))}
      {rank === 'legend' && (
        <g fill="#f5c84b">
          <path d="M58 14 L64 -2 L70 12 Z" />
          <path d="M74 8 L80 -10 L86 8 Z" />
          <path d="M90 12 L96 -2 L102 14 Z" />
        </g>
      )}
      <path d="M80 8 L138 30 V78 C138 112 112 136 80 152 C48 136 22 112 22 78 V30 Z" fill={`url(#${g}m)`} />
      <path d="M80 22 L126 39 V78 C126 105 106 125 80 138 C54 125 34 105 34 78 V39 Z" fill={`url(#${g}i)`} />
      <path d="M80 22 L126 39 V78 C126 105 106 125 80 138 C54 125 34 105 34 78 V39 Z" fill="none" stroke={mid} strokeOpacity="0.6" strokeWidth="1.5" />
      <path d="M80 48 L89.5 68 L111 70.5 L95 85 L99.5 106.5 L80 95.5 L60.5 106.5 L65 85 L49 70.5 L70.5 68 Z" fill={`url(#${g}m)`} />
      <path d="M80 8 L138 30 V44 L80 22 L22 44 V30 Z" fill="#fff" opacity="0.18" />
    </svg>
  );
};

// ───────────────────────── Escenas por deporte ─────────────────────────

const Scene = ({ children, tint = '#ffffff', h = 180 }: { children: ReactNode; tint?: string; h?: number }) => {
  const g = nid('sc');
  return (
    <svg className="art-bg" viewBox={`0 0 400 ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <radialGradient id={`${g}s`} cx="0.62" cy="0.05" r="0.9">
          <stop offset="0" stopColor={tint} stopOpacity="0.28" />
          <stop offset="0.5" stopColor={tint} stopOpacity="0.05" />
          <stop offset="1" stopColor={tint} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${g}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="400" height={h} fill="#0d0f13" />
      <rect width="400" height={h} fill={`url(#${g}s)`} />
      {children}
      <rect width="400" height={h} fill={`url(#${g}f)`} />
    </svg>
  );
};

const Dumbbell = ({ x, y, s = 1, r = -12, dark = false }: { x: number; y: number; s?: number; r?: number; dark?: boolean }) => {
  const g = nid('db');
  const plates = [
    [62, 104],
    [84, 92],
    [104, 76],
  ];
  return (
    <g transform={`translate(${x},${y}) rotate(${r}) scale(${s})`}>
      <defs>
        <linearGradient id={`${g}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dark ? '#3a3f48' : '#6b7280'} />
          <stop offset="0.18" stopColor={dark ? '#4b515c' : '#9aa1ad'} />
          <stop offset="0.5" stopColor={dark ? '#16181d' : '#22252c'} />
          <stop offset="1" stopColor={dark ? '#24272e' : '#3b4049'} />
        </linearGradient>
        <linearGradient id={`${g}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9dde4" />
          <stop offset="0.5" stopColor="#6c727d" />
          <stop offset="1" stopColor="#2b2f36" />
        </linearGradient>
      </defs>
      <rect x="-60" y="-7" width="120" height="14" rx="4" fill={`url(#${g}h)`} />
      {[1, -1].map((d) =>
        plates.map(([off, hgt], i) => (
          <rect key={`${d}${i}`} x={d === 1 ? off - 2 : -off - 18} y={-hgt / 2} width="20" height={hgt} rx="6" fill={`url(#${g}p)`} stroke="#000" strokeOpacity="0.5" />
        )),
      )}
      {[1, -1].map((d) => (
        <rect key={d} x={d === 1 ? 52 : -60} y="-15" width="8" height="30" rx="2" fill={`url(#${g}h)`} />
      ))}
    </g>
  );
};

const ART: Record<SportId, (h: number) => ReactNode> = {
  gym: (h) => {
    const k = Math.min(1, h / 190);
    return (
      <Scene h={h}>
        <ellipse cx={400 - 170 * k} cy={h - 14 * k} rx={170 * k} ry={16 * k} fill="#000" opacity="0.6" />
        <Dumbbell x={400 - 250 * k} y={h - 70 * k} s={0.9 * k} r={-8} dark />
        <Dumbbell x={400 - 140 * k} y={h - 62 * k} s={1.05 * k} r={-16} />
      </Scene>
    );
  },
  home: (h) => (
    <Scene h={h} tint="#9be7f2">
      <path d={`M40 ${h - 30} L360 ${h - 30} L320 ${h - 60} L80 ${h - 60} Z`} fill="#1d2b33" />
      <path d={`M40 ${h - 30} L360 ${h - 30} L360 ${h - 24} L40 ${h - 24} Z`} fill="#11191e" />
      <g transform={`translate(280 ${h - 96})`}>
        <path d="M-18 -30 Q0 -52 18 -30" fill="none" stroke="#9aa1ad" strokeWidth="9" />
        <circle cx="0" cy="0" r="34" fill="#2a2e36" />
        <ellipse cx="-10" cy="-12" rx="14" ry="9" fill="#fff" opacity="0.12" />
      </g>
    </Scene>
  ),
  football: (h) => (
    <Scene h={h} tint="#c7f36b">
      <path d={`M0 ${h} L130 ${h - 70} L270 ${h - 70} L400 ${h}`} fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
      <ellipse cx="270" cy={h - 22} rx="60" ry="10" fill="#000" opacity="0.6" />
      <g transform={`translate(270 ${h - 75})`}>
        <circle r="52" fill="#e9ecf1" />
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} transform={`rotate(${a}) translate(0 -38)`} d="M0 -10 L10 -3 L6 9 L-6 9 L-10 -3 Z" fill="#1b1e24" />
        ))}
        <path d="M0 -12 L11 -4 L7 10 L-7 10 L-11 -4 Z" fill="#1b1e24" />
        <circle r="52" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="3" />
        <ellipse cx="-18" cy="-22" rx="20" ry="12" fill="#fff" opacity="0.5" />
      </g>
    </Scene>
  ),
  running: (h) => (
    <Scene h={h} tint="#ffb072">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${-40 + i * 60} ${h} Q ${180 + i * 20} ${h - 90} ${420} ${h - 120 + i * 6}`} fill="none" stroke={i === 2 ? '#ff7a1a' : '#fff'} strokeOpacity={i === 2 ? 0.9 : 0.14} strokeWidth={i === 2 ? 3 : 2} />
      ))}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={250 + i * 26} y={h - 108 + i * 4} width={60 - i * 14} height="3" rx="1.5" fill="#ff7a1a" opacity={0.6 - i * 0.15} />
      ))}
    </Scene>
  ),
  swimming: (h) => (
    <Scene h={h} tint="#7fe3f0">
      <rect y={h * 0.35} width="400" height={h} fill="#0b2a33" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M0 ${h * 0.45 + i * 26} q 25 -8 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0`} fill="none" stroke="#2dd4e6" strokeOpacity={0.5 - i * 0.1} strokeWidth="2" />
      ))}
      {[0, 1].map((i) => (
        <line key={i} x1="0" x2="400" y1={h * 0.55 + i * 50} y2={h * 0.55 + i * 50} stroke="#f5c84b" strokeDasharray="10 6" strokeOpacity="0.5" strokeWidth="3" />
      ))}
    </Scene>
  ),
  calisthenics: (h) => (
    <Scene h={h} tint="#d6b8ff">
      <rect x="60" y="36" width="280" height="8" rx="4" fill="#9aa1ad" />
      {[150, 250].map((x) => (
        <g key={x}>
          <line x1={x} y1="44" x2={x} y2={h - 90} stroke="#8a919d" strokeWidth="2" />
          <circle cx={x} cy={h - 76} r="14" fill="none" stroke="#c7ccd5" strokeWidth="6" />
        </g>
      ))}
    </Scene>
  ),
  cycling: (h) => (
    <Scene h={h} tint="#ffe08a">
      {[150, 270].map((x) => (
        <g key={x}>
          <circle cx={x} cy={h - 60} r="44" fill="none" stroke="#c7ccd5" strokeWidth="5" />
          <circle cx={x} cy={h - 60} r="4" fill="#c7ccd5" />
          {[0, 30, 60, 90, 120, 150].map((a) => (
            <line key={a} x1={x} y1={h - 60} x2={x + 44 * Math.cos((a * Math.PI) / 180)} y2={h - 60 + 44 * Math.sin((a * Math.PI) / 180)} stroke="#c7ccd5" strokeOpacity="0.4" />
          ))}
        </g>
      ))}
      <path d={`M150 ${h - 60} L195 ${h - 110} L250 ${h - 110} L270 ${h - 60} M195 ${h - 110} L215 ${h - 60} L150 ${h - 60} M250 ${h - 110} L215 ${h - 60}`} fill="none" stroke="#f5c84b" strokeWidth="5" strokeLinejoin="round" />
    </Scene>
  ),
  mobility: (h) => (
    <Scene h={h} tint="#cdb2ff">
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx="260" cy={h - 70} r={30 + i * 22} fill="none" stroke="#a35cff" strokeOpacity={0.6 - i * 0.12} strokeWidth="2" strokeDasharray={i % 2 ? '4 6' : undefined} />
      ))}
    </Scene>
  ),
  recovery: (h) => (
    <Scene h={h} tint="#a7f3c8">
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${200 + i * 50} ${h - 30} C ${170 + i * 50} ${h - 90}, ${230 + i * 50} ${h - 140}, ${260 + i * 50} ${h - 120} C ${250 + i * 50} ${h - 80}, ${230 + i * 50} ${h - 50}, ${200 + i * 50} ${h - 30} Z`} fill="#3ddc84" opacity={0.5 - i * 0.12} />
      ))}
    </Scene>
  ),
  other: (h) => (
    <Scene h={h} tint="#ffe08a">
      <g transform={`translate(270 ${h - 110})`}>
        <path d="M-34 0 H34 V20 C34 48 18 62 0 64 C-18 62 -34 48 -34 20 Z" fill="#e9b53a" />
        <rect x="-8" y="64" width="16" height="18" fill="#c98d17" />
        <rect x="-26" y="82" width="52" height="10" rx="3" fill="#7a4f06" />
      </g>
    </Scene>
  ),
};

// ───────────────────────── Fotografías ─────────────────────────
// Fotos de Pexels (licencia Pexels: uso libre). Empaquetadas en public/media
// como WebP para que funcionen sin conexión. Si una foto no carga, se muestra
// la ilustración vectorial equivalente.

export type PhotoId = SportId | 'welcome' | 'streak';

const FOCAL: Partial<Record<PhotoId, string>> = {
  football: 'center 45%',
  running: 'center 30%',
  calisthenics: 'center 25%',
  cycling: 'center 55%',
  mobility: 'center 30%',
  recovery: 'center 30%',
  other: 'center 25%',
  home: 'center 60%',
  welcome: 'center 45%',
};

/** Variantes de miniatura disponibles por deporte (además de la principal). */
const THUMB_VARIANTS: Partial<Record<PhotoId, number>> = { gym: 3, football: 3, running: 3, swimming: 3, cycling: 3, calisthenics: 3, mobility: 3, home: 3, other: 2, recovery: 2 };

export const photoUrl = (id: PhotoId, thumb = false, variant = 0) => {
  const n = THUMB_VARIANTS[id] ?? 1;
  const v = thumb ? variant % n : 0;
  return `./media/${id}${v ? `-${v + 1}` : ''}${thumb ? '-thumb' : ''}.webp`;
};

const Photo = ({ id, thumb, variant = 0, fallback }: { id: PhotoId; thumb?: boolean; variant?: number; fallback: ReactNode }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <img
      className="art-photo"
      src={photoUrl(id, thumb, variant)}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      style={{ objectPosition: FOCAL[id] ?? 'center' }}
    />
  );
};

export const SportArt = ({ sport, photo, height = 180, children, className = '' }: { sport: SportId; photo?: PhotoId; height?: number; children?: ReactNode; className?: string }) => (
  <div className={`art ${className}`} style={{ minHeight: height }}>
    <Photo id={photo ?? sport} fallback={ART[sport](height)} />
    <div className="art-content" style={{ minHeight: height }}>{children}</div>
  </div>
);

export const SportThumb = ({ sport, variant = 0 }: { sport: SportId; variant?: number }) => (
  <div className="thumb">
    <Photo id={sport} thumb variant={variant} fallback={ART[sport](310)} />
  </div>
);

/** Foto de portada a sangre con degradado hacia el fondo. */
export const HeroPhoto = ({ id, height = 380, children }: { id: PhotoId; height?: number; children?: ReactNode }) => (
  <div style={{ position: 'relative', height, overflow: 'hidden' }}>
    <Photo id={id} fallback={<AthletesArt height={height} />} />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,6,8,.35) 0%, rgba(5,6,8,0) 30%, rgba(5,6,8,.2) 60%, var(--bg) 100%)' }} />
    {children}
  </div>
);

// ───────────────────────── Bienvenida ─────────────────────────

/** Figuras anatómicas femenina y masculina con iluminación de contorno. */
export const AthletesArt = ({ height = 360 }: { height?: number }) => {
  const g = nid('ath');
  const glow = { chest: '#3d7bff', delts_front: '#2dd4e6', delts_side: '#2dd4e6', abs: '#a6ee4a', obliques: '#3d7bff', quads: '#a35cff', biceps: '#2dd4e6', forearms: '#3d7bff', traps: '#3d7bff', adductors: '#a35cff', calves: '#2dd4e6' } as const;
  return (
    <div style={{ position: 'relative', height, overflow: 'hidden' }}>
      <svg viewBox="0 0 400 360" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden>
        <defs>
          <radialGradient id={g} cx="0.5" cy="0.35" r="0.6">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="360" fill={`url(#${g})`} />
      </svg>
      <div style={{ position: 'absolute', left: '50%', bottom: -20, transform: 'translateX(-78%)', opacity: 0.95, filter: 'drop-shadow(0 0 24px rgba(61,123,255,.35))' }}>
        <BodyMap sex="male" view="front" fills={glow} opacity={Object.fromEntries(Object.keys(glow).map((k) => [k, 0.55]))} height={height * 1.05} baseFill="#2b303b" />
      </div>
      <div style={{ position: 'absolute', left: '50%', bottom: -30, transform: 'translateX(-8%)', filter: 'drop-shadow(0 0 22px rgba(166,238,74,.25))' }}>
        <BodyMap sex="female" view="front" fills={glow} opacity={Object.fromEntries(Object.keys(glow).map((k) => [k, 0.5]))} height={height * 0.95} baseFill="#2b303b" />
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 55%, var(--bg) 100%)' }} />
    </div>
  );
};

/** Escena de montaña al amanecer con una figura en la cima. */
export const MountainArt = ({ height = 320 }: { height?: number }) => {
  const g = nid('mt');
  return (
    <svg viewBox="0 0 400 320" width="100%" height={height} preserveAspectRatio="xMidYMax slice" aria-hidden style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`${g}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1f2b" />
          <stop offset="0.55" stopColor="#5b6478" />
          <stop offset="0.8" stopColor="#c9a27a" />
          <stop offset="1" stopColor="#f0c48a" />
        </linearGradient>
        <linearGradient id={`${g}fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--bg)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--bg)" stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect width="400" height="320" fill={`url(#${g}sky)`} />
      <path d="M0 230 L60 190 L110 210 L170 150 L230 200 L290 170 L340 196 L400 160 V320 H0 Z" fill="#3a4152" opacity="0.7" />
      <path d="M0 260 L80 214 L140 236 L210 186 L250 214 L300 120 L330 150 L360 140 L400 180 V320 H0 Z" fill="#20242e" />
      <path d="M0 300 L120 256 L200 276 L300 236 L400 262 V320 H0 Z" fill="#0d0f14" />
      <g transform="translate(300 106)" fill="#0d0f14">
        <circle cx="0" cy="-10" r="4" />
        <path d="M-4 -5 H4 L5 8 L3 8 L2.5 16 H-2.5 L-3 8 L-5 8 Z" />
      </g>
      <rect width="400" height="320" fill={`url(#${g}fade)`} />
    </svg>
  );
};
