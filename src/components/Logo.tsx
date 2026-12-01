export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 512 512" aria-label="ATHLETIC OS">
    <defs>
      <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3d7bff" />
        <stop offset="1" stopColor="#22d3ee" />
      </linearGradient>
    </defs>
    <rect width="512" height="512" rx="112" fill="#0b0d12" />
    <path d="M256 92 L392 400 H330 L256 226 L182 400 H120 Z" fill="url(#logo-g)" />
    <path d="M196 330 H316 L298 372 H214 Z" fill="#c6f432" />
  </svg>
);

export const Wordmark = () => (
  <div className="row" style={{ ['--gap' as string]: '8px' }}>
    <Logo size={26} />
    <span className="display" style={{ fontSize: 20, letterSpacing: '0.06em' }}>
      ATHLETIC <span style={{ color: 'var(--blue-2)' }}>OS</span>
    </span>
  </div>
);
