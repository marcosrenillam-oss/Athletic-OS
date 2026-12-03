import type { BodyScan, ISODate, MuscleId, MuscleRankId, UserProfile, WorkoutLog } from '@/domain/types';
import { MUSCLES } from '@/data/catalog';
import { bodyOf } from '@/domain/profile';
import { addDays, diffDays, today } from '@/utils/date';
import { fmtDuration, fmtNumber, fmtPace, fmtW } from '@/utils/format';
import { getExercise } from './exerciseLookup';
import { e1rm, isWorkingSet } from './metrics';
import { isValidLog } from './validity';
import {
  BIKE_SPEED, BODY_STANDARDS, ENDURANCE_MUSCLES, EXERCISE_STANDARDS, FOOTBALL_MIN_WEEK, LIFT_STANDARDS, RUN_5K_SPEED,
  STROKE_FACTOR, SWIM_400_SPEED, TIERS, tierOf, tierScore, type Thresholds,
} from './standards';

/**
 * Nivel de cada músculo a partir de MEDICIONES:
 *  - Fuerza: mejor 1RM estimado de cada ejercicio, relativo a tu peso y comparado con su estándar.
 *  - Resistencia: ritmo o velocidad equivalentes (5 km corriendo, 400 m nadando, media en bici).
 *  - Foto: proporciones medidas en tu análisis corporal más reciente.
 * El nivel del músculo es la mejor de sus mediciones; las antiguas pierden valor poco a poco.
 */

export type EvidenceKind = 'strength' | 'endurance' | 'photo';
export interface Evidence {
  kind: EvidenceKind;
  score: number; // 0–6
  source: string; // ejercicio o deporte
  detail: string; // la medición
  next?: string; // qué hace falta para el siguiente nivel
  date?: ISODate;
  exerciseId?: string;
  /** Umbrales de la marca y cómo expresarlos ("21:00 en 5 km", "1,5× tu peso"…). */
  t?: Thresholds;
  target?: (value: number) => string;
  cap?: number;
}

export interface MuscleLevel {
  id: MuscleId;
  score: number | null; // null = sin medir
  rank: MuscleRankId;
  label: string; // "Intermedio II"
  progress: number; // 0–1 dentro del nivel
  best?: Evidence;
  strength?: Evidence;
  endurance?: Evidence;
  photo?: Evidence;
}

export interface LevelsResult {
  muscles: Record<MuscleId, MuscleLevel>;
  overall: { score: number; label: string; rank: MuscleRankId; measured: number } | null;
  bodyweightKg: number;
  bodyweightEstimated: boolean;
  /** Nivel de cada ejercicio medido (mejor marca), con el objetivo para el siguiente. */
  exercises: Record<string, Evidence & { rank: MuscleRankId; label: string; progress: number }>;
}

const decay = (score: number, date: ISODate, ref: ISODate) => {
  const days = diffDays(ref, date);
  return Math.max(0, score - Math.max(0, (days - 90) / 90) * 0.5);
};


export const computeMuscleLevels = (logs: WorkoutLog[], profile: UserProfile | null, scans: BodyScan[] = [], ref: ISODate = today()): LevelsResult => {
  const sex = bodyOf(profile);
  const bw = profile?.weightKg && profile.weightKg > 25 ? profile.weightKg : sex === 'female' ? 62 : 75;
  const from = addDays(ref, -365);
  const valid = logs.filter((l) => l.date >= from && l.date <= ref && isValidLog(l));

  const strength: Partial<Record<MuscleId, Evidence>> = {};
  const endurance: Partial<Record<MuscleId, Evidence>> = {};
  const offer = (map: typeof strength, muscles: MuscleId[], ev: Evidence, penalty = 0) => {
    const s = ev.score - penalty;
    if (s <= 0) return;
    // Objetivo para el siguiente nivel DE ESTE músculo (los secundarios necesitan una marca mayor)
    const nextIdx = Math.floor(s) + 1;
    const thrIdx = nextIdx + penalty - 1;
    let next = ev.next;
    if (ev.t && ev.target) next = nextIdx <= 5 && thrIdx <= 4 && (ev.cap === undefined || nextIdx < ev.cap) ? `${TIERS[nextIdx].name}: ${ev.target(ev.t[thrIdx])}` : ev.next;
    for (const m of muscles) if (!map[m] || map[m]!.score < s) map[m] = { ...ev, score: s, next };
  };

  // ── Fuerza: mejor marca por ejercicio
  const bestByEx: Record<string, Evidence> = {};
  for (const l of valid) {
    for (const e of l.gym?.exercises ?? []) {
      const std = EXERCISE_STANDARDS[e.exerciseId];
      const ex = getExercise(e.exerciseId);
      if (!std || !ex) continue;
      for (const st of e.sets.filter(isWorkingSet)) {
        let ev: Evidence | null = null;
        if ('lift' in std) {
          const one = e1rm(st.weightKg ?? 0, st.reps ?? 0);
          if (!one) continue;
          const t = LIFT_STANDARDS[std.lift][sex];
          const ratio = one / std.f / bw;
          const score = decay(tierScore(ratio, t), l.date, ref);
          const f = std.f;
          ev = {
            kind: 'strength', score, source: ex.name, exerciseId: ex.id, date: l.date, t,
            detail: `1RM estimado ${fmtW(one)} · ${fmtNumber(one / bw, 2)}× tu peso`,
            target: (thr) => `${fmtW(thr * bw * f)} de 1RM (${fmtNumber(thr * f, 2)}× tu peso)`,
          };
        } else {
          const b = BODY_STANDARDS[std.body];
          const t = b[sex];
          // Con lastre, se convierte a repeticiones equivalentes con tu peso
          const extra = st.weightKg ?? 0;
          const raw = b.unit === 's' ? st.durationSec ?? 0 : st.reps ?? 0;
          if (!raw) continue;
          const eq = b.unit === 'reps' && extra > 0 ? 30 * (e1rm(bw + extra, Math.min(12, raw)) / bw - 1) : raw;
          const value = eq * std.f;
          const score = decay(tierScore(value, t), l.date, ref);
          const u = b.unit === 's' ? 's' : 'rep.';
          const f = std.f;
          ev = {
            kind: 'strength', score, source: ex.name, exerciseId: ex.id, date: l.date, t,
            detail: `${fmtNumber(raw)} ${u}${extra ? ` con ${fmtW(extra)} de lastre` : ''} en una serie`,
            target: (thr) => `${fmtNumber(Math.ceil(thr / f))} ${u} seguidas`,
          };
        }
        if (ev && (!bestByEx[ex.id] || bestByEx[ex.id].score < ev.score)) bestByEx[ex.id] = ev;
      }
    }
  }
  const exercises: LevelsResult['exercises'] = {};
  for (const ev of Object.values(bestByEx)) {
    const t = tierOf(ev.score);
    const nextIdx = Math.floor(ev.score) + 1;
    exercises[ev.exerciseId!] = {
      ...ev,
      rank: t.tier.id,
      label: t.label,
      progress: t.progress,
      next: ev.t && ev.target && nextIdx <= 5 ? `${TIERS[nextIdx].name}: ${ev.target(ev.t[nextIdx - 1])}` : undefined,
    };
    const ex = getExercise(ev.exerciseId!)!;
    offer(strength, ex.primary, ev);
    offer(strength, ex.secondary, ev, 1);
  }

  // ── Resistencia
  const best = { run: null as Evidence | null, swim: null as Evidence | null, bike: null as Evidence | null };
  for (const l of valid) {
    if (l.run && l.run.distanceKm >= 1.5 && l.run.durationSec > 0) {
      const t5 = l.run.durationSec * Math.pow(5 / l.run.distanceKm, 1.06);
      const t = RUN_5K_SPEED[sex];
      const score = decay(tierScore(5 / (t5 / 3600), t), l.date, ref);
      if (!best.run || best.run.score < score) {
        best.run = {
          kind: 'endurance', score, source: 'Running', date: l.date, t,
          detail: `${fmtNumber(l.run.distanceKm, 1)} km a ${fmtPace(l.run.durationSec / l.run.distanceKm)} → 5 km equivalentes en ${fmtDuration(Math.round(t5))}`,
          target: (thr) => `5 km en ${fmtDuration(Math.round((5 / thr) * 3600))} (${fmtPace(3600 / thr)})`,
        };
      }
    }
    if (l.swim && l.swim.distanceM >= 100 && l.swim.durationSec > 0) {
      const t400 = (l.swim.durationSec / (STROKE_FACTOR[l.swim.stroke] ?? 1)) * Math.pow(400 / l.swim.distanceM, 1.06);
      const t = SWIM_400_SPEED[sex];
      const score = decay(tierScore(400 / t400, t), l.date, ref);
      if (!best.swim || best.swim.score < score) {
        best.swim = {
          kind: 'endurance', score, source: 'Natación', date: l.date, t,
          detail: `${fmtNumber(l.swim.distanceM)} m a ${fmtPace(l.swim.durationSec / (l.swim.distanceM / 100), '/100 m')} → 400 m libre equivalentes en ${fmtDuration(Math.round(t400))}`,
          target: (thr) => `ritmo de ${fmtPace(100 / thr, '/100 m')} en crol`,
        };
      }
    }
    if (l.cycling && l.cycling.type !== 'indoor' && l.cycling.durationSec >= 20 * 60 && l.cycling.distanceKm >= 5) {
      const kmh = l.cycling.distanceKm / (l.cycling.durationSec / 3600);
      const climb = Math.min(1.3, 1 + (l.cycling.elevationM ?? 0) / l.cycling.distanceKm / 100);
      const eq = kmh * climb * (l.cycling.type === 'mtb' ? 1.25 : 1);
      const t = BIKE_SPEED[sex];
      const score = decay(tierScore(eq, t), l.date, ref);
      if (!best.bike || best.bike.score < score) {
        best.bike = {
          kind: 'endurance', score, source: 'Ciclismo', date: l.date, t,
          target: (thr) => `${fmtNumber(thr, 1)} km/h de media en llano`,
          detail: `${fmtNumber(l.cycling.distanceKm, 1)} km a ${fmtNumber(kmh, 1)} km/h de media${climb > 1.02 || l.cycling.type === 'mtb' ? ` (equivale a ${fmtNumber(eq, 1)} km/h en llano)` : ''}`,
        };
      }
    }
  }
  if (best.run) offer(endurance, ENDURANCE_MUSCLES.running.primary, best.run), offer(endurance, ENDURANCE_MUSCLES.running.secondary, best.run, 1);
  if (best.swim) offer(endurance, ENDURANCE_MUSCLES.swimming.primary, best.swim), offer(endurance, ENDURANCE_MUSCLES.swimming.secondary, best.swim, 1);
  if (best.bike) offer(endurance, ENDURANCE_MUSCLES.cycling.primary, best.bike), offer(endurance, ENDURANCE_MUSCLES.cycling.secondary, best.bike, 1);
  // Fútbol: minutos jugados en las últimas 4 semanas
  const fmin = valid.filter((l) => l.football && l.date > addDays(ref, -28)).reduce((s, l) => s + l.football!.minutes, 0) / 4;
  if (fmin > 0) {
    const t = FOOTBALL_MIN_WEEK[sex];
    const score = Math.min(3.99, tierScore(fmin, t));
    offer(endurance, ENDURANCE_MUSCLES.football.primary, {
      kind: 'endurance', score, source: 'Fútbol', t, cap: 4,
      detail: `${fmtNumber(fmin)} min de juego por semana (últimas 4 semanas)`,
      target: (thr) => `${fmtNumber(thr)} min de juego por semana`,
      next: 'Tope por minutos: suma fuerza o carrera para subir más',
    });
  }

  // ── Foto: el análisis más reciente de los últimos 6 meses
  const scan = [...scans].filter((s) => s.date <= ref && s.date > addDays(ref, -180)).sort((a, b) => b.date.localeCompare(a.date))[0];

  const muscles = {} as Record<MuscleId, MuscleLevel>;
  const measured: number[] = [];
  for (const def of MUSCLES) {
    const m = def.id;
    const photoScore = scan?.scores[m];
    const photo: Evidence | undefined = photoScore
      ? { kind: 'photo', score: decay(photoScore, scan!.date, ref), source: 'Análisis por foto', date: scan!.date, detail: 'Estimación por proporciones de tu silueta' }
      : undefined;
    const evs = [strength[m], endurance[m], photo].filter(Boolean) as Evidence[];
    const top = evs.sort((a, b) => b.score - a.score)[0];
    if (!top) {
      muscles[m] = { id: m, score: null, rank: 'none', label: 'Sin medir', progress: 0 };
      continue;
    }
    const t = tierOf(top.score);
    measured.push(top.score);
    muscles[m] = { id: m, score: top.score, rank: t.tier.id, label: t.label, progress: t.progress, best: top, strength: strength[m], endurance: endurance[m], photo };
  }
  const avg = measured.length ? measured.reduce((a, b) => a + b, 0) / measured.length : 0;
  const ot = tierOf(avg);
  return {
    muscles,
    overall: measured.length ? { score: avg, label: ot.label, rank: ot.tier.id, measured: measured.length } : null,
    bodyweightKg: bw,
    exercises,
    bodyweightEstimated: !(profile?.weightKg && profile.weightKg > 25),
  };
};

/** Puntos débiles: músculos medidos claramente por debajo de tu media, y músculos sin medir. */
export const weakPoints = (r: LevelsResult) => {
  const list = Object.values(r.muscles);
  const avg = r.overall?.score ?? 0;
  const weak = list.filter((m) => m.score !== null && m.score < avg - 0.7).sort((a, b) => a.score! - b.score!);
  const strong = list.filter((m) => m.score !== null && m.score >= avg + 0.5).sort((a, b) => b.score! - a.score!);
  const unmeasured = list.filter((m) => m.score === null);
  return { weak, strong, unmeasured };
};
