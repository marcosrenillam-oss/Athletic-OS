let n = 0;

/** Marca: "A" metálica plateada. */
export const LogoMark = ({ size = 32 }: { size?: number }) => {
  const id = `lm${n++}`;
  return (
    <svg width={size} height={size * 0.82} viewBox="70 76 372 344" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#b9bfca" />
          <stop offset="0.6" stopColor="#7f8794" />
          <stop offset="1" stopColor="#e6e9ef" />
        </linearGradient>
      </defs>
      <path d="M256 86 L428 408 H344 L256 236 L168 408 H84 Z" fill={`url(#${id})`} />
      <path d="M214 300 H316 L330 326 H200 Z" fill={`url(#${id})`} opacity=".9" />
    </svg>
  );
};

export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 512 512" aria-label="ATHLETIC OS">
    <defs>
      <linearGradient id="logo-s" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#b9bfca" />
        <stop offset="0.6" stopColor="#7f8794" />
        <stop offset="1" stopColor="#e6e9ef" />
      </linearGradient>
    </defs>
    <rect width="512" height="512" rx="112" fill="#0b0c0f" />
    <path d="M256 86 L428 408 H344 L256 236 L168 408 H84 Z" fill="url(#logo-s)" />
    <path d="M214 300 H316 L330 326 H200 Z" fill="url(#logo-s)" opacity=".9" />
  </svg>
);

const silver = {
  background: 'linear-gradient(180deg, #ffffff 0%, #c9ced7 55%, #8d95a3 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
} as const;

export const Wordmark = ({ size = 18 }: { size?: number }) => (
  <div className="row" style={{ ['--gap' as string]: '8px' }}>
    <LogoMark size={size * 1.4} />
    <span className="wordmark" style={{ fontSize: size, ...silver }}>
      Athletic OS
    </span>
  </div>
);

/** Logotipo grande centrado (bienvenida). */
export const BrandLockup = ({ compact = false }: { compact?: boolean }) => (
  <div className="center" style={{ display: 'grid', justifyItems: 'center', gap: compact ? 6 : 10 }}>
    <LogoMark size={compact ? 60 : 96} />
    <span className="wordmark" style={{ fontSize: compact ? 26 : 34, ...silver }}>
      Athletic OS
    </span>
  </div>
);
