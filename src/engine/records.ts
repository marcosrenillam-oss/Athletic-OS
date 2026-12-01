import type { ISODate, SportId, WorkoutLog } from '@/domain/types';
import { e1rm, exerciseVolume, workingSets } from './metrics';
import { getExercise } from './exerciseLookup';
import { isValidLog } from './validity';

export type RecordUnit = 'kg' | 'reps' | 's' | 'km' | 'm' | 'pace_km' | 'pace_100m' | 'kmh' | 'goals' | 'assists';

export interface RecordEvent {
  key: string;
  label: string;
  sport: SportId;
  exerciseId?: string;
  value: number;
  unit: RecordUnit;
  better: 'higher' | 'lower';
  date: ISODate;
  logId: string;
  previous?: number;
  /** Primera marca registrada: establece la base, no es una mejora. */
  baseline: boolean;
}

interface Candidate {
  key: string;
  label: string;
  value: number;
  unit: RecordUnit;
  better: 'higher' | 'lower';
  exerciseId?: string;
}

const candidatesFor = (log: WorkoutLog): Candidate[] => {
  const out: Candidate[] = [];
  if (log.gym) {
    for (const entry of log.gym.exercises) {
      const ex = getExercise(entry.exerciseId);
      if (!ex) continue;
      const sets = workingSets(entry);
      if (!sets.length) continue;
      const id = ex.id;
      const n = ex.name;
      const maxW = Math.max(0, ...sets.map((s) => (s.reps ?? 0) > 0 ? s.weightKg ?? 0 : 0));
      if (maxW > 0) {
        out.push({ key: `ex:${id}:weight`, label: `${n} · carga máxima`, value: maxW, unit: 'kg', better: 'higher', exerciseId: id });
        const best1rm = Math.max(0, ...sets.map((s) => e1rm(s.weightKg ?? 0, s.reps ?? 0)));
        if (best1rm > 0)
          out.push({ key: `ex:${id}:e1rm`, label: `${n} · 1RM estimado`, value: Math.round(best1rm * 10) / 10, unit: 'kg', better: 'higher', exerciseId: id });
        const vol = exerciseVolume(entry);
        if (vol > 0) out.push({ key: `ex:${id}:volume`, label: `${n} · volumen en sesión`, value: vol, unit: 'kg', better: 'higher', exerciseId: id });
      } else {
        const maxReps = Math.max(0, ...sets.map((s) => s.reps ?? 0));
        if (maxReps > 0) out.push({ key: `ex:${id}:reps`, label: `${n} · repeticiones`, value: maxReps, unit: 'reps', better: 'higher', exerciseId: id });
      }
      const maxT = Math.max(0, ...sets.map((s) => s.durationSec ?? 0));
      if (maxT > 0) out.push({ key: `ex:${id}:time`, label: `${n} · tiempo`, value: maxT, unit: 's', better: 'higher', exerciseId: id });
    }
  }
  if (log.run && log.run.distanceKm > 0) {
    const r = log.run;
    out.push({ key: 'run:longest', label: 'Carrera más larga', value: r.distanceKm, unit: 'km', better: 'higher' });
    const pace = r.durationSec / r.distanceKm;
    for (const [d, lbl] of [[5, '5 km'], [10, '10 km'], [21.0975, 'media maratón'], [42.195, 'maratón']] as const) {
      if (r.distanceKm >= d && r.durationSec > 0)
        out.push({ key: `run:pace_${d}`, label: `Mejor ritmo en ≥ ${lbl}`, value: Math.round(pace), unit: 'pace_km', better: 'lower' });
    }
  }
  if (log.swim && log.swim.distanceM > 0) {
    const s = log.swim;
    out.push({ key: 'swim:longest', label: 'Nado más largo', value: s.distanceM, unit: 'm', better: 'higher' });
    if (s.distanceM >= 400 && s.durationSec > 0)
      out.push({ key: 'swim:pace100', label: 'Mejor ritmo /100 m (≥ 400 m)', value: Math.round(s.durationSec / (s.distanceM / 100)), unit: 'pace_100m', better: 'lower' });
  }
  if (log.cycling && log.cycling.distanceKm > 0) {
    const c = log.cycling;
    out.push({ key: 'bike:longest', label: 'Ruta más larga', value: c.distanceKm, unit: 'km', better: 'higher' });
    if (c.distanceKm >= 20 && c.durationSec > 0)
      out.push({ key: 'bike:speed', label: 'Mejor velocidad media (≥ 20 km)', value: Math.round((c.distanceKm / (c.durationSec / 3600)) * 10) / 10, unit: 'kmh', better: 'higher' });
    if (c.elevationM) out.push({ key: 'bike:elev', label: 'Mayor desnivel', value: c.elevationM, unit: 'm', better: 'higher' });
  }
  if (log.football?.kind === 'match') {
    const f = log.football;
    if (f.goals > 0) out.push({ key: 'fb:goals', label: 'Goles en un partido', value: f.goals, unit: 'goals', better: 'higher' });
    if (f.assists > 0) out.push({ key: 'fb:assists', label: 'Asistencias en un partido', value: f.assists, unit: 'assists', better: 'higher' });
  }
  return out;
};

export const sortLogs = (logs: WorkoutLog[]) =>
  [...logs].sort((a, b) => (a.date === b.date ? a.startedAt.localeCompare(b.startedAt) : a.date.localeCompare(b.date)));

export interface RecordsResult {
  /** Mejor marca actual por clave */
  best: Record<string, RecordEvent>;
  /** Todas las mejoras en orden cronológico (incluye la base) */
  events: RecordEvent[];
}

/** Recorre el historial cronológicamente y detecta cada mejora de marca. */
export const computeRecords = (logs: WorkoutLog[]): RecordsResult => {
  const best: Record<string, RecordEvent> = {};
  const events: RecordEvent[] = [];
  for (const log of sortLogs(logs)) {
    if (!isValidLog(log)) continue;
    for (const c of candidatesFor(log)) {
      const prev = best[c.key];
      const improves = !prev || (c.better === 'higher' ? c.value > prev.value : c.value < prev.value);
      if (!improves) continue;
      const ev: RecordEvent = {
        ...c,
        sport: log.sport,
        date: log.date,
        logId: log.id,
        previous: prev?.value,
        baseline: !prev,
      };
      best[c.key] = ev;
      events.push(ev);
    }
  }
  return { best, events };
};

/** Récords reales (mejoras sobre una marca previa), excluye cargas de volumen para no saturar. */
export const prEvents = (r: RecordsResult) => r.events.filter((e) => !e.baseline && !e.key.endsWith(':volume'));

export const prsForLog = (r: RecordsResult, logId: string) => prEvents(r).filter((e) => e.logId === logId);
