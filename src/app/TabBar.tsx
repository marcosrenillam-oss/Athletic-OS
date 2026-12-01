import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BrainCircuit, ChartColumn, Dumbbell, House, Timer, UserRound } from 'lucide-react';
import { useStore } from '@/store/store';
import { useElapsed } from '@/features/train/useElapsed';

const TABS = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/coach', label: 'Coach', icon: BrainCircuit },
  { to: '/train', label: 'Entrenar', icon: Dumbbell, center: true },
  { to: '/progress', label: 'Progreso', icon: ChartColumn },
  { to: '/profile', label: 'Perfil', icon: UserRound },
];

export const TabBar = () => {
  const active = useStore((s) => s.active);
  const loc = useLocation();
  const nav = useNavigate();
  const elapsed = useElapsed(active?.startedAt);
  const showBanner = active && !loc.pathname.startsWith('/train/session');
  return (
    <>
      {showBanner && (
        <button className="active-banner" onClick={() => nav('/train/session')}>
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
      <nav className="tabbar" aria-label="Navegación principal">
        {TABS.map(({ to, label, icon: Icon, end, center }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `tab ${isActive ? 'on' : ''} ${center ? 'center' : ''}`}>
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
