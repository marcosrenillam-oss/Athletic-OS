import type { FriendSnapshot, PersistedState } from '@/domain/types';
import { derive } from '@/store/derived';
import { periodBounds, streak, summarize } from '@/engine/stats';
import { challengeById } from '@/data/challenges';
import { challengeProgress } from '@/engine/challenges';
import { RANKS } from '@/engine/xp';
import { today } from '@/utils/date';
import { computeMuscleLevels } from '@/engine/levels';
import { MUSCLES } from '@/data/catalog';

/**
 * Código de atleta: instantánea pública codificada en base64url para compartir
 * por enlace sin servidor. Solo incluye datos de resumen (nunca la foto ni el historial).
 */

const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export const buildSnapshot = (s: Pick<PersistedState, 'profile' | 'logs' | 'challenges'> & { bodyScans?: PersistedState['bodyScans'] }): FriendSnapshot | null => {
  const p = s.profile;
  if (!p) return null;
  const d = derive(s.logs);
  const st = streak(s.logs);
  const w = [0, -1, -2, -3].map((o) => {
    const b = periodBounds('week', undefined, o);
    const sum = summarize(s.logs, b.from, b.to);
    return { s: sum.sessions, m: Math.round(sum.minutes) };
  });
  const month = periodBounds('month');
  const bySport = summarize(s.logs, month.from, month.to).bySport;
  const sp = Object.entries(bySport).sort((a, b) => (b[1]?.minutes ?? 0) - (a[1]?.minutes ?? 0)).slice(0, 3).map(([k]) => k);
  const ch = s.challenges
    .map((c) => ({ c, def: challengeById(c.id) }))
    .filter((x) => x.def)
    .map(({ c, def }) => ({ c, pr: challengeProgress(def!, c.joinedAt, s.logs) }))
    .filter((x) => x.pr.status === 'active' || x.pr.status === 'completed')
    .slice(0, 6)
    .map(({ c, pr }) => ({ id: c.id, j: c.joinedAt, c: pr.current, t: pr.target }));
  const lv = computeMuscleLevels(s.logs, p, s.bodyScans ?? []);
  const ml = MUSCLES.map((m) => Math.round((lv.muscles[m.id].score ?? 0) * 10) / 10);
  const { photo: _photo, ...av } = p.avatar;
  void _photo;
  return { v: 1, id: p.id, n: p.name.slice(0, 40), av, lv: d.level.level, rk: d.rank.rank.id, xp: d.xp.total, st: st.days, sw: st.weeks, pr: d.prCount, w, sp, ch, ml, at: today() };
};

export const encodeSnapshot = (f: FriendSnapshot) => b64url(JSON.stringify(f));

const num = (v: unknown, max = 1e7) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
const str = (v: unknown, max = 40) => (typeof v === 'string' ? v.slice(0, max) : '');
const color = (v: unknown, fb: string) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : fb);
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : today());

/** Decodifica y valida un código recibido de otra persona (datos no confiables). */
export const decodeSnapshot = (code: string): FriendSnapshot => {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(unb64url(code.trim()));
  } catch {
    throw new Error('El código no es válido.');
  }
  if (!raw || raw.v !== 1 || typeof raw.id !== 'string') throw new Error('El código no es de ATHLETIC OS.');
  const av = (raw.av ?? {}) as Record<string, unknown>;
  const hair = ['short', 'long', 'bun', 'buzz', 'curly'].includes(av.hair as string) ? (av.hair as FriendSnapshot['av']['hair']) : 'short';
  return {
    v: 1,
    id: str(raw.id, 64),
    n: str(raw.n) || 'Atleta',
    av: { body: av.body === 'male' ? 'male' : 'female', hair, skin: color(av.skin, '#eec1a0'), accent: color(av.accent, '#3d7bff'), hairColor: color(av.hairColor, '#1c1611') },
    lv: num(raw.lv, 999),
    rk: RANKS.some((r) => r.id === raw.rk) ? (raw.rk as string) : 'rookie',
    xp: num(raw.xp),
    st: num(raw.st, 3650),
    sw: num(raw.sw, 520),
    pr: num(raw.pr, 1e5),
    w: (Array.isArray(raw.w) ? raw.w : []).slice(0, 4).map((x) => ({ s: num((x as { s: unknown }).s, 99), m: num((x as { m: unknown }).m, 10080) })),
    sp: (Array.isArray(raw.sp) ? raw.sp : []).filter((x): x is string => typeof x === 'string').slice(0, 3),
    ch: (Array.isArray(raw.ch) ? raw.ch : [])
      .slice(0, 6)
      .map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x.id === 'string' && challengeById(x.id as string))
      .map((x) => ({ id: x.id as string, j: date(x.j), c: num(x.c), t: num(x.t) })),
    ml: Array.isArray(raw.ml) ? MUSCLES.map((_, i) => Math.min(5.99, num((raw.ml as unknown[])[i], 6))) : undefined,
    at: date(raw.at),
  };
};

/** Enlace que, al abrirse, añade al atleta como amigo. */
export const friendLink = (code: string, extra = '') => `${location.origin}${location.pathname}#/friends?add=${code}${extra}`;
