import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, Crown, Share2, Trash2, UserPlus, Users } from 'lucide-react';
import type { FriendSnapshot } from '@/domain/types';
import { useStore } from '@/store/store';
import { Avatar } from '@/components/Avatar';
import { RankBadge } from '@/components/Art';
import { RANKS } from '@/engine/xp';
import { challengeById } from '@/data/challenges';
import { confirmAction, Empty, Field, SectionHead, Segmented, toast, TopBar } from '@/ui/ui';
import { diffDays, today } from '@/utils/date';
import { fmtMinutes, fmtNumber } from '@/utils/format';
import { buildSnapshot, decodeSnapshot, encodeSnapshot, friendLink } from './athleteCode';
import { shareLink } from './share';
import { DuelSheet } from './DuelSheet';

type Metric = 'week' | 'level' | 'streak' | 'records';
const METRIC: Record<Metric, { label: string; value: (f: FriendSnapshot) => number; fmt: (v: number) => string }> = {
  week: { label: 'Esta semana', value: (f) => f.w[0]?.m ?? 0, fmt: (v) => fmtMinutes(v) },
  level: { label: 'Nivel', value: (f) => f.lv * 1e6 + f.xp, fmt: (v) => `Nivel ${Math.floor(v / 1e6)}` },
  streak: { label: 'Racha', value: (f) => f.st, fmt: (v) => `${v} ${v === 1 ? 'día' : 'días'}` },
  records: { label: 'Récords', value: (f) => f.pr, fmt: (v) => `${fmtNumber(v)} récords` },
};

/** Extrae el código de un enlace o texto pegado. */
const extractCode = (input: string) => {
  const m = input.match(/[?&]add=([A-Za-z0-9_-]+)/);
  return (m ? m[1] : input).trim();
};

export const FriendsScreen = () => {
  const st = useStore();
  const nav = useNavigate();
  const [qs, setQs] = useSearchParams();
  const [metric, setMetric] = useState<Metric>('week');
  const [paste, setPaste] = useState('');
  const me = useMemo(() => buildSnapshot(st), [st.profile, st.logs, st.challenges, st.bodyScans]);
  const [duel, setDuel] = useState<FriendSnapshot | null>(null);
  const myCode = me ? encodeSnapshot(me) : '';

  const add = (raw: string, joinId?: string | null) => {
    try {
      const f = decodeSnapshot(extractCode(raw));
      if (f.id === st.profile?.id) {
        toast('Ese es tu propio enlace');
        return;
      }
      const r = st.upsertFriend(f);
      toast(r === 'added' ? `${f.n} añadido a tus amigos` : `Datos de ${f.n} actualizados`, <Users size={16} />);
      setPaste('');
      if (joinId && challengeById(joinId)) {
        const already = useStore.getState().challenges.some((c) => c.id === joinId);
        if (!already) st.joinChallenge(joinId);
        nav('/progress/challenges', { replace: true });
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Código no válido');
    }
  };

  useEffect(() => {
    const code = qs.get('add');
    if (code) {
      const join = qs.get('join');
      setQs({}, { replace: true });
      add(code, join);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const board = [...(me ? [{ ...me, isMe: true }] : []), ...st.friends.map((f) => ({ ...f, isMe: false }))].sort((a, b) => METRIC[metric].value(b) - METRIC[metric].value(a));

  const shareMine = async () => {
    const r = await shareLink('Mi perfil en ATHLETIC OS', `Sígueme en ATHLETIC OS: nivel ${me?.lv}, racha de ${me?.st} días.`, friendLink(myCode));
    if (r === 'copied') toast('Enlace copiado');
    if (r === 'failed') toast('No se pudo compartir');
  };

  return (
    <div className="screen">
      <TopBar back title="Amigos" />
      <p className="small text-2" style={{ marginBottom: 14 }}>
        Sin cuentas ni servidores: compartes tu enlace de atleta y tus amigos el suyo. Sus datos se actualizan cada vez que te envían un enlace nuevo.
      </p>

      {me && (
        <div className="card" style={{ background: 'var(--hero)' }}>
          <div className="row">
            <Avatar config={st.profile!.avatar} size={52} />
            <div className="grow">
              <div className="h3">{me.n}</div>
              <div className="tiny muted">Nivel {me.lv} · {RANKS.find((r) => r.id === me.rk)?.name} · racha {me.st} d</div>
            </div>
            <RankBadge rank={me.rk as never} size={44} />
          </div>
          <div className="row mt-16">
            <button className="btn accent grow" onClick={shareMine}><Share2 size={16} /> Compartir mi enlace</button>
            <button
              className="btn"
              aria-label="Copiar enlace"
              style={{ borderRadius: 999 }}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(friendLink(myCode));
                  toast('Enlace copiado');
                } catch {
                  toast('No se pudo copiar');
                }
              }}
            >
              <Copy size={16} />
            </button>
          </div>
        </div>
      )}

      <div className="section">
        <SectionHead title="Clasificación" />
        <Segmented value={metric} onChange={setMetric} options={(Object.keys(METRIC) as Metric[]).map((m) => ({ id: m, label: METRIC[m].label }))} />
        {st.friends.length === 0 ? (
          <Empty icon={<Users size={22} />} title="Aún no tienes amigos añadidos" text="Comparte tu enlace o pega aquí abajo el de un amigo." />
        ) : (
          <div className="list mt-16">
            {board.map((f, i) => {
              const age = f.isMe ? 0 : diffDays(today(), f.at);
              return (
                <div key={f.id} className="list-row" style={f.isMe ? { background: 'color-mix(in srgb, var(--accent) 8%, transparent)' } : { cursor: 'pointer' }} onClick={f.isMe ? undefined : () => setDuel(f)}>
                  <span className="num" style={{ width: 22, fontSize: 18, color: i === 0 ? 'var(--gold)' : 'var(--muted)' }}>{i === 0 ? <Crown size={18} /> : i + 1}</span>
                  <Avatar config={f.av} size={38} ring={false} />
                  <div className="grow">
                    <div className="small bold ellipsis">{f.isMe ? `${f.n} (tú)` : f.n}</div>
                    <div className="tiny muted">{f.isMe ? 'En directo' : age === 0 ? 'Actualizado hoy' : `Actualizado hace ${age} ${age === 1 ? 'día' : 'días'}`}</div>
                  </div>
                  <span className="small bold kbd-num">{METRIC[metric].fmt(METRIC[metric].value(f))}</span>
                  {!f.isMe && (
                    <button className="icon-btn sm plain" aria-label={`Quitar a ${f.n}`} onClick={async (e) => { e.stopPropagation(); if (await confirmAction(`¿Quitar a ${f.n}?`, { danger: true, ok: 'Quitar' })) st.removeFriend(f.id); }}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {metric === 'week' && st.friends.length > 0 && <p className="tiny muted mt-8">Minutos de la semana según la última actualización de cada amigo.</p>}
        {st.friends.length > 0 && <p className="tiny muted mt-4">Toca a un amigo para el cara a cara músculo a músculo.</p>}
        {me && duel && <DuelSheet me={me} friend={duel} onClose={() => setDuel(null)} />}
      </div>

      <div className="section card">
        <Field label="Añadir un amigo" hint="Pega su enlace o código de atleta. También puedes abrir directamente el enlace que te envíe.">
          <textarea className="textarea" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="https://…#/friends?add=…" style={{ minHeight: 70 }} />
        </Field>
        <button className="btn primary block mt-8" disabled={!paste.trim()} onClick={() => add(paste)}><UserPlus size={16} /> Añadir</button>
      </div>

      {st.friends.some((f) => f.ch.length) && (
        <div className="section">
          <SectionHead title="Retos de tus amigos" action="Mis retos" to="/progress/challenges" />
          <div className="list">
            {st.friends.flatMap((f) =>
              f.ch.map((c) => (
                <div key={f.id + c.id + c.j} className="list-row">
                  <Avatar config={f.av} size={30} ring={false} />
                  <div className="grow">
                    <div className="small bold">{challengeById(c.id)?.name}</div>
                    <div className="tiny muted">{f.n} · {Math.min(100, Math.round((c.c / Math.max(1, c.t)) * 100))}%</div>
                  </div>
                  {!st.challenges.some((x) => x.id === c.id) && (
                    <button className="btn sm accent" onClick={() => { st.joinChallenge(c.id); toast('Te has unido al reto'); }}>Unirme</button>
                  )}
                </div>
              )),
            )}
          </div>
        </div>
      )}
    </div>
  );
};
