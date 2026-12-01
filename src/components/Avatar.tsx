import type { ReactElement } from 'react';
import type { AvatarConfig } from '@/domain/types';

export const SKIN_TONES = ['#f6d7c3', '#eec1a0', '#d9a07a', '#b97b54', '#8d5a3b', '#5e3b26'];
export const HAIR_COLORS = ['#1c1611', '#4a2f1d', '#8a5a33', '#d6b06b', '#b8b8b8', '#7a2e2a'];
export const ACCENTS = ['#3d7bff', '#22d3ee', '#a35cff', '#ff7a1a', '#f5b82e', '#c6f432'];

export const DEFAULT_AVATAR: AvatarConfig = { body: 'female', hair: 'long', skin: SKIN_TONES[1], accent: ACCENTS[0], hairColor: HAIR_COLORS[1] };

const HAIR: Record<AvatarConfig['hair'], (c: string) => ReactElement> = {
  short: (c) => <path d="M34.5 43 Q33 23 50 22 Q67 23 65.5 43 Q63 31 50 30.5 Q37 31 34.5 43Z" fill={c} />,
  buzz: (c) => <path d="M35.5 40 Q35 25 50 24.5 Q65 25 64.5 40 Q62 31 50 30.5 Q38 31 35.5 40Z" fill={c} opacity={0.9} />,
  long: (c) => (
    <path d="M33.5 47 Q31 21 50 21 Q69 21 66.5 47 L69 70 Q63 66 62.5 50 Q60 32 50 31.5 Q40 32 37.5 50 Q37 66 31 70Z" fill={c} />
  ),
  bun: (c) => (
    <g fill={c}>
      <circle cx="50" cy="17" r="7.5" />
      <path d="M34.5 43 Q33 24 50 23 Q67 24 65.5 43 Q63 31.5 50 31 Q37 31.5 34.5 43Z" />
    </g>
  ),
  curly: (c) => (
    <g fill={c}>
      {[
        [37, 33], [42, 27], [50, 25], [58, 27], [63, 33], [35, 40], [65, 40],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6.5" />
      ))}
    </g>
  ),
};

export const Avatar = ({ config, size = 56, ring = true }: { config: AvatarConfig; size?: number; ring?: boolean }) => {
  const id = `av${Math.round(size)}${config.accent.slice(1)}`;
  const female = config.body === 'female';
  const hair = config.hairColor ?? HAIR_COLORS[0];
  if (config.photo)
    return (
      <span style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0, display: 'inline-block', padding: ring ? 2 : 0, background: ring ? config.accent : 'transparent' }}>
        <img src={config.photo} alt="Foto de perfil" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', border: ring ? '2px solid var(--bg)' : 0 }} />
      </span>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="Avatar" role="img" style={{ flexShrink: 0 }}>
      <defs>
        <radialGradient id={`${id}g`} cx="70%" cy="20%" r="90%">
          <stop offset="0" stopColor={config.accent} stopOpacity="0.9" />
          <stop offset="1" stopColor="#0c0f16" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}c)`}>
        {config.hair === 'long' && HAIR.long(hair)}
        <rect x="43.5" y="56" width="13" height="16" rx="5" fill={config.skin} style={{ filter: 'brightness(.9)' }} />
        <path d={female ? 'M19 102 Q21 76 50 72 Q79 76 81 102Z' : 'M12 102 Q15 74 50 70 Q85 74 88 102Z'} fill="#161a23" />
        <path d={female ? 'M41 73 L50 82 L59 73' : 'M40 71 L50 81 L60 71'} fill="none" stroke={config.accent} strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="50" cy="44" rx={female ? 14.5 : 15.5} ry="17" fill={config.skin} />
        {config.hair !== 'long' && HAIR[config.hair](hair)}
        {config.hair === 'long' && <path d="M35 45 Q35 27 50 26.5 Q65 27 65 45 Q61 33 50 33 Q39 33 35 45Z" fill={hair} />}
      </g>
      {ring && <circle cx="50" cy="50" r="48" fill="none" stroke={config.accent} strokeOpacity="0.7" strokeWidth="2" />}
    </svg>
  );
};

/** Redimensiona una imagen a un cuadrado JPEG para guardarla localmente. */
export const fileToAvatar = (file: File, size = 320): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d')!;
      const m = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
