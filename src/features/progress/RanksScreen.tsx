import { bodyOf } from '@/domain/profile';
import { Share2, Calendar, CheckCircle2, ChevronRight, Circle, Compass, Dumbbell, Flame, Footprints, Lock, Medal, Mountain, Star, Target, Trophy, Waves, Zap } from 'lucide-react';
import type { BadgeTier, UnlockedAchievement } from '@/engine/achievements';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { levelFromXp, RANKS } from '@/engine/xp';
import { exerciseName } from '@/engine/exerciseLookup';
import { workingSets } from '@/engine/metrics';
import { sportById } from '@/data/catalog';
import { SportBadge } from '@/components/SportIcon';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, SectionHead, toast, TopBar } from '@/ui/ui';
import { shareCard } from '@/features/social/share';
import { RankBadge } from '@/components/Art';
import { BodyMap } from '@/components/BodyMap';
import { computeMuscleStatus } from '@/engine/muscles';
import { MUSCLE_RANK_NAMES, muscleById } from '@/data/catalog';
import type { MuscleId, MuscleRankId } from '@/domain/types';
import { formatDate } from '@/utils/date';
import { fmtNumber } from '@/utils/format';
import type { SportId } from '@/domain/types';

const TIER: Record<BadgeTier, [string, string]> = {
  bronze: ['#d08b52', '#7a4724'],
  silver: ['#dfe6f0', '#7d8796'],
  gold: ['#ffd66b', '#b9820a'],
  platinum: ['#a6f0ff', '#3d7bff'],
};
const ICONS = { flame: Flame, trophy: Trophy, medal: Medal, zap: Zap, target: Target, mountain: Mountain, waves: Waves, footprints: Footprints, dumbbell: Dumbbell, calendar: Calendar, compass: Compass, star: Star };

export const Badge = ({ a, size = 64 }: { a: UnlockedAchievement; size?: number }) => {
  const [c1, c2] = TIER[a.tier];
  const Icon = ICONS[a.icon];
  const locked = !a.unlockedAt;
  const id = `b${a.id}`;
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={locked ? 'var(--surface-3)' : c1} />
            <stop offset="1" stopColor={locked ? 'var(--surface-2)' : c2} />
          </linearGradient>
        </defs>
        <path d="M32 3 L57 17 V47 L32 61 L7 47 V17 Z" fill={`url(#${id})`} stroke={locked ? 'var(--line-strong)' : 'rgba(255,255,255,.35)'} strokeWidth="1.5" />
        <path d="M32 9 L52 20.5 V43.5 L32 55 L12 43.5 V20.5 Z" fill="none" stroke={locked ? 'var(--line)' : 'rgba(0,0,0,.18)'} strokeWidth="1.2" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: locked ? 'var(--muted)' : '#16110a' }}>
        {locked ? <Lock size={size * 0.28} /> : <Icon size={size * 0.36} strokeWidth={2.2} />}
      </div>
    </div>
  );
};

export const RanksScreen = () => {
  const d = useDerived();
  const logs = useStore((s) => s.logs);
  const unlocked = d.achievements.filter((a) => a.unlockedAt).sort((a, b) => b.unlockedAt!.localeCompare(a.unlockedAt!));
  const locked = d.achievements.filter((a) => !a.unlockedAt).sort((a, b) => b.progress - a.progress);
  const rankIdx = RANKS.indexOf(d.rank.rank);
  const nav = useNavigate();
  const colors = useStore((s) => s.settings.rankColors);
  const sex = bodyOf(useStore((s) => s.profile));
  const ORDER: MuscleRankId[] = ['none', 'beginner', 'good', 'advanced', 'elite'];
  const muscleTop = useMemo(() => Object.values(computeMuscleStatus(logs)).filter((m) => m.rank !== 'none').sort((a, b) => ORDER.indexOf(b.rank) - ORDER.indexOf(a.rank) || b.weeklyAvg - a.weeklyAvg).slice(0, 6) as { id: MuscleId; rank: MuscleRankId }[],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [logs]);

  // Niveles por deporte (misma curva sobre el XP de cada deporte)
  const sportLevels = Object.entries(d.xp.bySport).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)) as [SportId, number][];

  // Niveles por ejercicio: XP de ejercicio = 3 por serie efectiva + 20 por récord
  const exXp: Record<string, number> = {};
  for (const l of logs) for (const e of l.gym?.exercises ?? []) exXp[e.exerciseId] = (exXp[e.exerciseId] ?? 0) + workingSets(e).length * 3;
  for (const ev of d.records.events) if (!ev.baseline && ev.exerciseId) exXp[ev.exerciseId] = (exXp[ev.exerciseId] ?? 0) + 20;
  const topEx = Object.entries(exXp).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const recentXp = d.xp.breakdown.filter((b) => b.valid).slice(-6).reverse();
  const logTitle = (id: string) => logs.find((l) => l.id === id)?.title ?? '';

  return (
    <div className="screen">
      <TopBar back title="Rangos y logros" />
      <div className="card center" style={{ background: 'var(--hero)', paddingTop: 8 }}>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <RankBadge rank={d.rank.rank.id} size={150} wings />
        </div>
        <div className="display" style={{ fontSize: 34 }}>{d.rank.rank.name}</div>
        <div className="small text-2">Nivel {d.level.level}</div>
        <div className="bar gold mt-16" style={{ height: 7, maxWidth: 260, margin: '16px auto 0' }}>
          <span style={{ width: `${d.level.progress * 100}%` }} />
        </div>
        <div className="tiny muted kbd-num mt-8">{fmtNumber(d.level.into)} / {fmtNumber(d.level.needed)} XP · {fmtNumber(d.xp.total)} XP total</div>
        <button
          className="btn sm mt-16"
          style={{ borderRadius: 999 }}
          onClick={async () => {
            const r = await shareCard(
              { sport: 'gym', eyebrow: 'Mi rango', accent: '#f5c84b', title: d.rank.rank.name, stats: [['Nivel', String(d.level.level)], ['XP total', fmtNumber(d.xp.total)], ['Récords', fmtNumber(d.prCount)], ['Insignias', `${unlocked.length}/${d.achievements.length}`]] },
              `Rango ${d.rank.rank.name} · nivel ${d.level.level} en ATHLETIC OS`,
            );
            if (r === 'downloaded') toast('Imagen descargada');
          }}
        >
          <Share2 size={14} /> Compartir mi rango
        </button>
      </div>

      {muscleTop.length > 0 && (
        <div className="section">
          <SectionHead title="Tus rangos por músculo" action="Ver todos" to="/muscles" />
          <div className="row scroll-x" style={{ ['--gap' as string]: '10px', margin: '0 -16px', padding: '0 16px' }}>
            {muscleTop.map((m) => {
              const view = muscleById(m.id).view === 'back' ? 'back' : 'front';
              return (
                <button key={m.id} className="card tight center" style={{ minWidth: 96, padding: '10px 6px' }} onClick={() => nav('/muscles')}>
                  <div style={{ height: 84, display: 'grid', placeItems: 'center' }}>
                    <BodyMap sex={sex} view={view} fills={{ [m.id]: colors[m.rank] }} height={84} focus={m.id} />
                  </div>
                  <div className="tiny bold mt-4 ellipsis">{muscleById(m.id).name}</div>
                  <div className="tiny" style={{ color: colors[m.rank] }}>{MUSCLE_RANK_NAMES[m.rank]}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {unlocked[0] && (
        <button className="card tap row section" onClick={() => document.getElementById('insignias')?.scrollIntoView({ behavior: 'smooth' })}>
          <Trophy size={26} color="var(--gold)" />
          <div className="grow">
            <div className="small bold">¡Nuevo logro!</div>
            <div className="h3">{unlocked[0].name}</div>
          </div>
          <ChevronRight size={18} className="muted" />
        </button>
      )}

      {d.rank.next && (
        <div className="section">
          <SectionHead title={`Para llegar a ${d.rank.next.name}`} />
          <div className="card stack">
            {d.rank.requirements.map((r) => (
              <div key={r.label}>
                <div className="row between small">
                  <span className="row" style={{ ['--gap' as string]: '6px' }}>{r.done ? <CheckCircle2 size={15} color="var(--green)" /> : <Circle size={15} className="muted" />} {r.label}</span>
                  <span className="muted kbd-num">{Math.min(r.current, r.target)}/{r.target}</span>
                </div>
                <div className="mt-4"><Bar value={r.current / r.target} color={r.done ? 'var(--green)' : 'var(--blue)'} /></div>
              </div>
            ))}
            <p className="tiny muted">Los rangos exigen nivel, constancia (semanas con 2+ sesiones válidas) y récords verificables. Registrar sesiones vacías no suma.</p>
          </div>
        </div>
      )}

      <div className="section">
        <SectionHead title="Escala de rangos" />
        <div className="row scroll-x" style={{ ['--gap' as string]: '8px', margin: '0 -16px', padding: '0 16px' }}>
          {RANKS.map((r, i) => (
            <div key={r.id} className="center card tight" style={{ minWidth: 104, padding: '10px 6px', opacity: i <= rankIdx ? 1 : 0.5, borderColor: i === rankIdx ? r.color : undefined }}>
              <div style={{ display: 'grid', placeItems: 'center' }}><RankBadge rank={r.id} size={46} /></div>
              <div className="tiny bold mt-4" style={{ color: i <= rankIdx ? r.color : undefined }}>{r.name}</div>
              <div className="tiny muted">Nivel {r.minLevel}</div>
              <div className="tiny muted" style={{ whiteSpace: 'nowrap' }}>{r.minActiveWeeks} sem · {r.minPRs} PR</div>
            </div>
          ))}
        </div>
      </div>

      {sportLevels.length > 0 && (
        <div className="section">
          <SectionHead title="Nivel por deporte" />
          <div className="list">
            {sportLevels.map(([sp, xp]) => {
              const lv = levelFromXp(xp);
              return (
                <div key={sp} className="list-row">
                  <SportBadge sport={sp} />
                  <div className="grow">
                    <div className="row between small"><span className="bold">{sportById(sp).name}</span><span className="muted">Nivel {lv.level}</span></div>
                    <div className="mt-4"><Bar value={lv.progress} color={sportById(sp).color} /></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {topEx.length > 0 && (
        <div className="section">
          <SectionHead title="Nivel por ejercicio" />
          <div className="list">
            {topEx.map(([id, xp]) => {
              const lv = levelFromXp(xp);
              return (
                <div key={id} className="list-row">
                  <div className="grow">
                    <div className="row between small"><span className="bold ellipsis">{exerciseName(id)}</span><span className="muted">Nivel {lv.level}</span></div>
                    <div className="mt-4"><Bar value={lv.progress} /></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="section">
        <div id="insignias" />
        <SectionHead title={`Insignias · ${unlocked.length}/${d.achievements.length}`} />
        <div className="grid-3">
          {[...unlocked, ...locked].map((a) => (
            <div key={a.id} className="card tight center" style={{ padding: '14px 8px' }} title={a.description}>
              <Badge a={a} size={58} />
              <div className="tiny bold mt-8">{a.name}</div>
              <div className="tiny muted" style={{ minHeight: 30 }}>{a.unlockedAt ? formatDate(a.unlockedAt, { year: true }) : a.description}</div>
              {!a.unlockedAt && <div className="mt-4"><Bar value={a.progress} height={4} /></div>}
              {!a.unlockedAt && <div className="tiny muted mt-4">{a.progressLabel}</div>}
            </div>
          ))}
        </div>
      </div>

      {recentXp.length > 0 && (
        <div className="section">
          <SectionHead title="XP reciente" />
          <div className="list">
            {recentXp.map((b) => (
              <div key={b.logId} className="list-row">
                <SportBadge sport={b.sport} />
                <div className="grow"><div className="small bold ellipsis">{logTitle(b.logId)}</div><div className="tiny muted">{formatDate(b.date)} · base {b.base} · trabajo {b.work}{b.records ? ` · récords ${b.records}` : ''}</div></div>
                <span className="num" style={{ fontSize: 18, color: 'var(--blue-2)' }}>+{b.total}</span>
              </div>
            ))}
          </div>
          <p className="tiny muted mt-8">XP = minutos (máx. 120) × intensidad + trabajo real del deporte + 20 por récord. Tope de 500 XP al día y mitad de XP desde la 3.ª sesión del día.</p>
        </div>
      )}
    </div>
  );
};
