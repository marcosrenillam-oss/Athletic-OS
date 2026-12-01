import { useNavigate } from 'react-router-dom';
import { Award, ChevronRight, Database, History, Pencil, Settings, Target } from 'lucide-react';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { Avatar } from '@/components/Avatar';
import { SportBadge } from '@/components/SportIcon';
import { EQUIPMENT, GOALS, LEVELS, PLACES, sportById, WEEKDAYS } from '@/data/catalog';
import { cssVar, TopBar } from '@/ui/ui';
import { validLogs } from '@/engine/stats';
import { fmtNumber } from '@/utils/format';

export const ProfileScreen = () => {
  const p = useStore((s) => s.profile)!;
  const logs = useStore((s) => s.logs);
  const d = useDerived();
  const nav = useNavigate();
  const valid = validLogs(logs);
  const hours = valid.reduce((s, l) => s + l.durationMin, 0) / 60;
  const age = p.birthYear ? new Date().getFullYear() - p.birthYear : undefined;
  const rows = [
    { icon: Pencil, label: 'Editar perfil', sub: 'Datos, avatar, deportes, material', to: '/profile/edit', c: 'var(--blue)' },
    { icon: Target, label: 'Objetivos', sub: 'Metas medibles y su progreso', to: '/profile/goals', c: 'var(--lime)' },
    { icon: Award, label: 'Rangos y logros', sub: `${d.achievements.filter((a) => a.unlockedAt).length} insignias desbloqueadas`, to: '/progress/ranks', c: 'var(--gold)' },
    { icon: History, label: 'Historial', sub: `${logs.length} entrenamientos registrados`, to: '/train/history', c: 'var(--cyan)' },
    { icon: Settings, label: 'Ajustes', sub: 'Tema, inicio, colores, temporizador', to: '/profile/settings', c: 'var(--violet)' },
    { icon: Database, label: 'Datos y privacidad', sub: 'Exportar, importar, demo, borrar', to: '/profile/data', c: 'var(--orange)' },
  ];
  return (
    <div className="screen">
      <TopBar title="Perfil" />
      <div className="card hero">
        <div className="row" style={{ ['--gap' as string]: '14px' }}>
          <Avatar config={p.avatar} size={76} />
          <div className="grow">
            <div className="display" style={{ fontSize: 28, textTransform: 'uppercase' }}>
              {p.name}
            </div>
            <div className="row mt-4" style={{ ['--gap' as string]: '6px' }}>
              <span className="tag" style={cssVar({ c: '#fff' })}>
                Nivel {d.level.level}
              </span>
              <span className="tag" style={cssVar({ c: 'var(--lime)' })}>
                {d.rank.rank.name}
              </span>
            </div>
          </div>
        </div>
        <div className="grid-3 mt-16">
          {[
            [fmtNumber(valid.length), 'Sesiones'],
            [fmtNumber(hours, 0), 'Horas'],
            [fmtNumber(d.prCount), 'Récords'],
          ].map(([v, l]) => (
            <div key={l} className="stat">
              <div className="num" style={{ fontSize: 26 }}>
                {v}
              </div>
              <div className="label">{l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="card">
          <div className="grid-2" style={{ rowGap: 14 }}>
            <Info label="Edad" value={age ? `${age} años` : '—'} />
            <Info label="Altura" value={p.heightCm ? `${p.heightCm} cm` : '—'} />
            <Info label="Peso" value={p.weightKg ? `${p.weightKg} kg` : '—'} />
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

      <div className="section list">
        {rows.map(({ icon: Icon, label, sub, to, c }) => (
          <button key={to} className="list-row" onClick={() => nav(to)}>
            <div className="ico" style={cssVar({ c })}>
              <Icon size={18} />
            </div>
            <div className="grow">
              <div className="bold">{label}</div>
              <div className="small muted">{sub}</div>
            </div>
            <ChevronRight size={18} className="chev" />
          </button>
        ))}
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
