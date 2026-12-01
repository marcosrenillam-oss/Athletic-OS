import { useNavigate } from 'react-router-dom';
import { Award, CalendarDays, Flag, Users, ChevronRight, CircleHelp, Database, History, Pencil, Settings, SlidersHorizontal, Target } from 'lucide-react';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { Avatar } from '@/components/Avatar';
import { SportBadge } from '@/components/SportIcon';
import { EQUIPMENT, GOALS, LEVELS, PLACES, sportById, WEEKDAYS } from '@/data/catalog';
import { TopBar } from '@/ui/ui';
import { validLogs } from '@/engine/stats';
import { fmtNumber, fmtW } from '@/utils/format';

export const ProfileScreen = () => {
  const p = useStore((s) => s.profile)!;
  const logs = useStore((s) => s.logs);
  const d = useDerived();
  const nav = useNavigate();
  const valid = validLogs(logs);
  const hours = valid.reduce((s, l) => s + l.durationMin, 0) / 60;
  const age = p.birthYear ? new Date().getFullYear() - p.birthYear : undefined;
  const rows = [
    { icon: Target, label: 'Mis objetivos', to: '/profile/goals' },
    { icon: CalendarDays, label: 'Mi plan semanal', to: '/coach/calendar' },
    { icon: SlidersHorizontal, label: 'Preferencias', to: '/profile/edit' },
    { icon: Settings, label: 'Configuración', to: '/profile/settings' },
    { icon: Award, label: 'Rangos y logros', to: '/progress/ranks' },
    { icon: Flag, label: 'Mis retos', to: '/progress/challenges' },
    { icon: Users, label: 'Amigos y clasificación', to: '/friends' },
    { icon: History, label: 'Historial', to: '/train/history' },
    { icon: Database, label: 'Datos y privacidad', to: '/profile/data' },
    { icon: CircleHelp, label: 'Ayuda y soporte', to: '/profile/help' },
  ];
  const sportsUsed = new Set(valid.map((l) => l.sport)).size;
  return (
    <div className="screen">
      <TopBar title="Perfil" right={<button className="icon-btn" aria-label="Editar perfil" onClick={() => nav('/profile/edit')}><Pencil size={17} /></button>} />
      <div className="center" style={{ display: 'grid', justifyItems: 'center' }}>
        <button style={{ position: 'relative' }} onClick={() => nav('/profile/edit')} aria-label="Editar avatar">
          <Avatar config={p.avatar} size={104} />
          <span style={{ position: 'absolute', right: 2, bottom: 4, width: 28, height: 28, borderRadius: '50%', background: 'var(--surface-3)', border: '2px solid var(--bg)', display: 'grid', placeItems: 'center' }}>
            <Pencil size={13} />
          </span>
        </button>
        <div className="display mt-16" style={{ fontSize: 26 }}>{p.name}</div>
        <div className="small bold gold-text mt-4">Nivel {d.rank.rank.name} · {d.level.level} · {fmtNumber(d.xp.total)} XP</div>
      </div>

      <div className="stat-strip mt-24">
        {[
          [fmtNumber(valid.length), 'Entrenamientos'],
          [`${fmtNumber(hours, 0)}h`, 'Tiempo'],
          [String(sportsUsed), sportsUsed === 1 ? 'Deporte' : 'Deportes'],
        ].map(([v, l]) => (
          <div key={l}>
            <div className="num" style={{ fontSize: 24 }}>{v}</div>
            <div className="tiny muted mt-4">{l}</div>
          </div>
        ))}
      </div>

      <div className="section list">
        {rows.map(({ icon: Icon, label, to }) => (
          <button key={to + label} className="list-row" onClick={() => nav(to)} style={{ minHeight: 50 }}>
            <Icon size={19} className="text-2" />
            <span className="grow bold small">{label}</span>
            <ChevronRight size={18} className="chev" />
          </button>
        ))}
      </div>

      <div className="section">
        <div className="eyebrow" style={{ marginBottom: 8 }}>Datos deportivos</div>
        <div className="card">
          <div className="grid-2" style={{ rowGap: 14 }}>
            <Info label="Edad" value={age ? `${age} años` : '—'} />
            <Info label="Altura" value={p.heightCm ? `${p.heightCm} cm` : '—'} />
            <Info label="Peso" value={p.weightKg ? fmtW(p.weightKg) : '—'} />
            <Info label="Nivel" value={LEVELS.find((l) => l.id === p.level)!.name} />
            <Info label="Objetivo principal" value={GOALS.find((g) => g.id === p.goals[0])?.name ?? '—'} />
            <Info label="Lugar" value={PLACES.find((x) => x.id === p.place)!.name} />
            <Info label="Días" value={p.availableDays.map((i) => WEEKDAYS[i]).join(' · ') || '—'} />
            <Info label="Sesión" value={`${p.sessionMinutes} min`} />
          </div>
          <div className="divider" />
          <div className="label">Deportes</div>
          <div className="row wrap mt-8">
            {p.sports.map((s) => (
              <div key={s} className="row" style={{ ['--gap' as string]: '6px' }}>
                <SportBadge sport={s} />
                <span className="small bold">{sportById(s).name}</span>
              </div>
            ))}
          </div>
          <div className="label mt-16">Material</div>
          <p className="small text-2 mt-4">{p.equipment.map((e) => EQUIPMENT.find((x) => x.id === e)?.name).join(', ')}</p>
        </div>
      </div>

    </div>
  );
};

const Info = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="tiny muted">{label}</div>
    <div className="small bold mt-4">{value}</div>
  </div>
);
