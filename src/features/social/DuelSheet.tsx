import { Crown } from 'lucide-react';
import type { FriendSnapshot } from '@/domain/types';
import { MUSCLES } from '@/data/catalog';
import { tierOf } from '@/engine/standards';
import { Avatar } from '@/components/Avatar';
import { TierBadge } from '@/components/TierBadge';
import { Sheet } from '@/ui/ui';

/** Cara a cara: tus niveles musculares frente a los de un amigo, con corona para quien va por delante. */
export const DuelSheet = ({ me, friend, onClose }: { me: FriendSnapshot; friend: FriendSnapshot; onClose: () => void }) => {
  const mine = me.ml ?? [];
  const theirs = friend.ml;
  const rows = MUSCLES.map((m, i) => ({ m, a: mine[i] ?? 0, b: theirs?.[i] ?? 0 })).filter((r) => r.a > 0 || r.b > 0);
  const winsA = rows.filter((r) => r.a > r.b + 0.05).length;
  const winsB = rows.filter((r) => r.b > r.a + 0.05).length;
  const badge = (v: number) => {
    if (!(v > 0)) return <TierBadge rank="none" size={28} />;
    const t = tierOf(v);
    return <TierBadge rank={t.tier.id} sub={t.sub} size={30} />;
  };
  const label = (v: number) => (v > 0 ? tierOf(v).label : 'Sin medir');

  return (
    <Sheet open onClose={onClose} title="Cara a cara">
      <div className="stack">
        <div className="row" style={{ justifyContent: 'space-around', textAlign: 'center' }}>
          <div className="stack" style={{ ['--gap' as string]: '4px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              {winsA > winsB && <Crown size={20} color="var(--gold)" style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)' }} />}
              <Avatar config={me.av} size={54} />
            </div>
            <div className="small bold">Tú</div>
          </div>
          <div className="display" style={{ fontSize: 34 }}>
            {winsA} <span className="muted" style={{ fontSize: 20 }}>–</span> {winsB}
          </div>
          <div className="stack" style={{ ['--gap' as string]: '4px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              {winsB > winsA && <Crown size={20} color="var(--gold)" style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)' }} />}
              <Avatar config={friend.av} size={54} />
            </div>
            <div className="small bold ellipsis" style={{ maxWidth: 110 }}>{friend.n}</div>
          </div>
        </div>
        {!theirs ? (
          <p className="small text-2 center">{friend.n} tiene una versión anterior de la app. Pídele que te vuelva a enviar su enlace para comparar músculo a músculo.</p>
        ) : rows.length === 0 ? (
          <p className="small text-2 center">Ninguno de los dos tiene músculos medidos todavía.</p>
        ) : (
          <div className="list">
            {rows.map(({ m, a, b }) => (
              <div key={m.id} className="list-row" style={{ ['--gap' as string]: '8px' }}>
                <div className="row" style={{ width: '36%', ['--gap' as string]: '6px', minWidth: 0 }}>
                  {badge(a)}
                  <span className="tiny" style={{ fontWeight: a > b + 0.05 ? 800 : 500 }}>{label(a)}</span>
                </div>
                <div className="grow center tiny bold" style={{ minWidth: 0, lineHeight: 1.2, color: a > b + 0.05 ? 'var(--accent)' : b > a + 0.05 ? 'var(--orange, #ff8a3d)' : undefined }}>
                  {m.name}
                </div>
                <div className="row" style={{ width: '36%', ['--gap' as string]: '6px', justifyContent: 'flex-end', minWidth: 0 }}>
                  <span className="tiny" style={{ fontWeight: b > a + 0.05 ? 800 : 500, textAlign: 'right' }}>{label(b)}</span>
                  {badge(b)}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="tiny muted">Los niveles de tu amigo son los de su último enlace compartido.</p>
      </div>
    </Sheet>
  );
};
