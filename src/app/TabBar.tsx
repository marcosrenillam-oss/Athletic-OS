import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BrainCircuit, ChartColumn, Dumbbell, House, PersonStanding, Timer, UserRound } from 'lucide-react';
import { useStore } from '@/store/store';
import { useElapsed } from '@/features/train/useElapsed';

const TABS = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/coach', label: 'Coach', icon: BrainCircuit },
  { to: '/train', label: 'Entrenar', icon: Dumbbell },
  { to: '/muscles', label: 'Músculos', icon: PersonStanding },
  { to: '/progress', label: 'Progreso', icon: ChartColumn },
  { to: '/profile', label: 'Perfil', icon: UserRound },
];

/** Oculta la barra al desplazarse hacia abajo y la muestra al subir (o cerca del inicio). */
const useHideOnScroll = (pathname: string) => {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    setHidden(false);
    const el = document.getElementById('scroller');
    if (!el) return;
    let lastY = el.scrollTop;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = el.scrollTop;
        const dy = y - lastY;
        // Al llegar al final vuelve a aparecer: así no queda un hueco vacío debajo del contenido
        const atEnd = y + el.clientHeight >= el.scrollHeight - 32;
        if (y < 40 || atEnd || el.scrollHeight <= el.clientHeight + 80) setHidden(false);
        else if (dy > 6) setHidden(true);
        else if (dy < -6) setHidden(false);
        if (Math.abs(dy) > 6 || y < 40) lastY = y;
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);
  return hidden;
};

export const TabBar = () => {
  const active = useStore((s) => s.active);
  const loc = useLocation();
  const nav = useNavigate();
  const elapsed = useElapsed(active?.startedAt);
  const hidden = useHideOnScroll(loc.pathname);
  const showBanner = active && !loc.pathname.startsWith('/train/session');
  return (
    <>
      {showBanner && (
        <button className={`active-banner ${hidden ? 'low' : ''}`} onClick={() => nav('/train/session')}>
          <Timer size={18} />
          <div className="grow" style={{ textAlign: 'left' }}>
            <div className="small bold ellipsis">{active.title}</div>
            <div className="tiny" style={{ opacity: 0.8 }}>
              Sesión en curso · {elapsed}
            </div>
          </div>
          <span className="small bold">Volver</span>
        </button>
      )}
      <nav className={`tabbar ${hidden ? 'hidden' : ''}`} aria-label="Navegación principal">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `tab ${isActive ? 'on' : ''}`}>
            <span className="pill">
              <Icon size={20} strokeWidth={2.1} />
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
};
