import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { del, get, set } from 'idb-keyval';
import type {
  ActiveSession,
  Exercise,
  ExerciseEntry,
  BodyScan,
  FriendSnapshot,
  Goal,
  PersistedState,
  PlannedSession,
  RecoveryLog,
  Routine,
  SessionPlan,
  SetEntry,
  Settings,
  SportId,
  TemplateExercise,
  UserProfile,
  WorkoutLog,
} from '@/domain/types';
import { DEFAULT_RANK_COLORS } from '@/data/catalog';
import { getExercise, setCustomExercises } from '@/engine/exerciseLookup';
import { exerciseHistory, parseRange, suggestNext } from '@/engine/progression';
import { workingSets } from '@/engine/metrics';
import { uid } from '@/utils/id';
import { toISODate } from '@/utils/date';
import { setWeightUnit } from '@/utils/format';

export const SCHEMA_VERSION = 1;

/**
 * Almacenamiento: IndexedDB; si el navegador lo bloquea (modo privado, visores
 * embebidos), cae a localStorage y, en último caso, a memoria.
 */
const memory = new Map<string, string>();
const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      memory.set(k, v);
    }
  },
  del: (k: string) => {
    try {
      localStorage.removeItem(k);
    } catch {
      memory.delete(k);
    }
  },
};
let idbOk = true;
const idbStorage: StateStorage = {
  getItem: async (k) => {
    if (idbOk) {
      try {
        return (await get<string>(k)) ?? ls.get(k);
      } catch {
        idbOk = false;
      }
    }
    return ls.get(k);
  },
  setItem: async (k, v) => {
    if (idbOk) {
      try {
        await set(k, v);
        return;
      } catch {
        idbOk = false;
      }
    }
    ls.set(k, v);
  },
  removeItem: async (k) => {
    if (idbOk) {
      try {
        await del(k);
        return;
      } catch {
        idbOk = false;
      }
    }
    ls.del(k);
  },
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  homeWidgets: [
    { id: 'level', visible: true },
    { id: 'stats', visible: true },
    { id: 'today', visible: true },
    { id: 'streak', visible: true },
    { id: 'week', visible: true },
    { id: 'load', visible: true },
    { id: 'goals', visible: true },
    { id: 'records', visible: true },
    { id: 'sports', visible: true },
    { id: 'coach', visible: true },
  ],
  rankColors: DEFAULT_RANK_COLORS,
  defaultRestSec: 90,
  weightUnit: 'kg',
  haptics: true,
  profilePublic: false,
};

const initial: PersistedState = {
  schemaVersion: SCHEMA_VERSION,
  profile: null,
  settings: DEFAULT_SETTINGS,
  logs: [],
  active: null,
  routines: [],
  customExercises: [],
  favorites: [],
  plans: [],
  recovery: [],
  goals: [],
  challenges: [],
  friends: [],
  bodyScans: [],
  demo: false,
};

export interface FinishMeta {
  title: string;
  durationMin: number;
  rpe?: number;
  notes?: string;
}

interface Actions {
  // Perfil y ajustes
  setProfile: (p: UserProfile) => void;
  updateProfile: (p: Partial<UserProfile>) => void;
  updateSettings: (s: Partial<Settings>) => void;

  // Registro
  addLog: (log: Omit<WorkoutLog, 'id'> & { id?: string }) => string;
  updateLog: (id: string, patch: Partial<WorkoutLog>) => void;
  deleteLog: (id: string) => void;

  // Sesión activa (gimnasio / casa / calistenia)
  startSession: (opts: { sport: SportId; title: string; template?: TemplateExercise[]; plannedId?: string; routineId?: string }) => void;
  addExercise: (exerciseId: string, template?: Partial<TemplateExercise>) => void;
  removeExercise: (entryId: string) => void;
  replaceExercise: (entryId: string, exerciseId: string) => void;
  moveExercise: (entryId: string, dir: -1 | 1) => void;
  toggleSuperset: (entryId: string) => void;
  addSet: (entryId: string, type?: SetEntry['type']) => void;
  updateSet: (entryId: string, setId: string, patch: Partial<SetEntry>) => void;
  removeSet: (entryId: string, setId: string) => void;
  updateEntry: (entryId: string, patch: Partial<ExerciseEntry>) => void;
  finishSession: (meta: FinishMeta) => string | null;
  cancelSession: () => void;

  // Rutinas y ejercicios
  saveRoutine: (r: Omit<Routine, 'id' | 'createdAt'> & { id?: string }) => string;
  deleteRoutine: (id: string) => void;
  saveCustomExercise: (e: Exercise) => void;
  deleteCustomExercise: (id: string) => void;
  toggleFavorite: (id: string) => void;

  // Planificación
  addPlan: (p: Omit<PlannedSession, 'id' | 'status'> & { status?: PlannedSession['status'] }) => string;
  addPlans: (ps: Omit<PlannedSession, 'id' | 'status'>[]) => void;
  updatePlan: (id: string, patch: Partial<PlannedSession>) => void;
  deletePlan: (id: string) => void;

  // Recuperación y objetivos
  upsertRecovery: (r: RecoveryLog) => void;
  saveGoal: (g: Omit<Goal, 'id' | 'createdAt'> & { id?: string }) => void;
  deleteGoal: (id: string) => void;
  joinChallenge: (id: string) => void;
  leaveChallenge: (id: string, joinedAt: string) => void;
  upsertFriend: (f: FriendSnapshot) => 'added' | 'updated';
  removeFriend: (id: string) => void;
  saveBodyScan: (b: BodyScan) => void;
  deleteBodyScan: (id: string) => void;

  // Datos
  importData: (data: PersistedState) => void;
  resetAll: () => void;
  replaceState: (patch: Partial<PersistedState>) => void;
}

export type Store = PersistedState & Actions;

/** Construye las series de un ejercicio a partir de la plantilla y el historial. */
const buildEntry = (exerciseId: string, logs: WorkoutLog[], t: Partial<TemplateExercise> = {}, defaultRest = 90): ExerciseEntry => {
  const ex = getExercise(exerciseId);
  const reps = t.reps ?? ex?.rec.reps ?? '8-12';
  const nSets = t.sets ?? ex?.rec.sets ?? 3;
  const range = parseRange(reps);
  const isTime = ex?.metric === 'time' || /\d\s*s\b/.test(reps);
  const sug = suggestNext(logs, exerciseId, reps);
  const lastSets = exerciseHistory(logs, exerciseId)[0]?.entry ? workingSets(exerciseHistory(logs, exerciseId)[0].entry) : [];
  const weight = t.weightKg ?? sug.weightKg ?? lastSets[0]?.weightKg;
  const sets: SetEntry[] = Array.from({ length: nSets }, (_, i) => ({
    id: uid('set'),
    type: 'normal',
    reps: isTime ? undefined : sug.reps ?? lastSets[i]?.reps ?? range?.[0],
    weightKg: ex?.metric === 'weight_reps' ? weight : undefined,
    durationSec: isTime ? sug.durationSec ?? (range?.[0] && reps.includes('s') ? range[0] : 30) : undefined,
    done: false,
  }));
  return { id: uid('ex'), exerciseId, restSec: t.restSec ?? ex?.rec.restSec ?? defaultRest, supersetGroup: t.supersetGroup, notes: t.note, sets };
};

const mapActive = (s: Store, fn: (a: ActiveSession) => ActiveSession) => (s.active ? { active: fn(s.active) } : {});
const mapEntry = (a: ActiveSession, entryId: string, fn: (e: ExerciseEntry) => ExerciseEntry): ActiveSession => ({
  ...a,
  exercises: a.exercises.map((e) => (e.id === entryId ? fn(e) : e)),
});

export const useStore = create<Store>()(
  persist(
    (setState, getState) => ({
      ...initial,

      setProfile: (profile) => setState({ profile: syncBody(profile) }),
      updateProfile: (p) => setState((s) => (s.profile ? { profile: syncBody({ ...s.profile, ...p }) } : {})),
      updateSettings: (p) => setState((s) => ({ settings: { ...s.settings, ...p } })),

      addLog: (log) => {
        const id = log.id ?? uid('log');
        setState((s) => ({ logs: [...s.logs, { ...log, id }] }));
        return id;
      },
      updateLog: (id, patch) => setState((s) => ({ logs: s.logs.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
      deleteLog: (id) =>
        setState((s) => ({
          logs: s.logs.filter((l) => l.id !== id),
          plans: s.plans.map((p) => (p.logId === id ? { ...p, status: 'planned', logId: undefined } : p)),
        })),

      startSession: ({ sport, title, template, plannedId, routineId }) => {
        const { logs, settings } = getState();
        setState({
          active: {
            id: uid('act'),
            sport,
            title,
            startedAt: new Date().toISOString(),
            plannedId,
            routineId,
            exercises: (template ?? []).map((t) => buildEntry(t.exerciseId, logs, t, settings.defaultRestSec)),
          },
        });
      },
      addExercise: (exerciseId, t) =>
        setState((s) => mapActive(s, (a) => ({ ...a, exercises: [...a.exercises, buildEntry(exerciseId, s.logs, t, s.settings.defaultRestSec)] }))),
      removeExercise: (entryId) => setState((s) => mapActive(s, (a) => ({ ...a, exercises: a.exercises.filter((e) => e.id !== entryId) }))),
      replaceExercise: (entryId, exerciseId) =>
        setState((s) =>
          mapActive(s, (a) => ({
            ...a,
            exercises: a.exercises.map((e) => {
              if (e.id !== entryId) return e;
              const fresh = buildEntry(exerciseId, s.logs, { sets: e.sets.filter((x) => x.type !== 'warmup').length, restSec: e.restSec, supersetGroup: e.supersetGroup }, s.settings.defaultRestSec);
              return { ...fresh, id: e.id };
            }),
          })),
        ),
      moveExercise: (entryId, dir) =>
        setState((s) =>
          mapActive(s, (a) => {
            const i = a.exercises.findIndex((e) => e.id === entryId);
            const j = i + dir;
            if (i < 0 || j < 0 || j >= a.exercises.length) return a;
            const ex = [...a.exercises];
            [ex[i], ex[j]] = [ex[j], ex[i]];
            return { ...a, exercises: ex };
          }),
        ),
      toggleSuperset: (entryId) =>
        setState((s) =>
          mapActive(s, (a) => {
            const i = a.exercises.findIndex((e) => e.id === entryId);
            const cur = a.exercises[i];
            const next = a.exercises[i + 1];
            if (!cur || !next) return a;
            const linked = cur.supersetGroup && cur.supersetGroup === next.supersetGroup;
            const group = linked ? undefined : cur.supersetGroup ?? uid('ss');
            return {
              ...a,
              exercises: a.exercises.map((e, k) => {
                if (k === i) return { ...e, supersetGroup: linked ? (a.exercises[i - 1]?.supersetGroup === e.supersetGroup ? e.supersetGroup : undefined) : group };
                if (k === i + 1) return { ...e, supersetGroup: linked ? (a.exercises[i + 2]?.supersetGroup === e.supersetGroup ? e.supersetGroup : undefined) : group };
                return e;
              }),
            };
          }),
        ),
      addSet: (entryId, type = 'normal') =>
        setState((s) =>
          mapActive(s, (a) =>
            mapEntry(a, entryId, (e) => {
              const ref = [...e.sets].reverse().find((x) => x.type !== 'warmup') ?? e.sets[e.sets.length - 1];
              const ns: SetEntry = {
                id: uid('set'),
                type,
                reps: ref?.reps,
                weightKg: type === 'warmup' && ref?.weightKg ? Math.round((ref.weightKg * 0.5) / 2.5) * 2.5 : ref?.weightKg,
                durationSec: ref?.durationSec,
                done: false,
              };
              // Las series de calentamiento van al principio
              if (type === 'warmup') {
                const lastWarm = e.sets.map((x) => x.type).lastIndexOf('warmup');
                const sets = [...e.sets];
                sets.splice(lastWarm + 1, 0, ns);
                return { ...e, sets };
              }
              return { ...e, sets: [...e.sets, ns] };
            }),
          ),
        ),
      updateSet: (entryId, setId, patch) =>
        setState((s) => mapActive(s, (a) => mapEntry(a, entryId, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? { ...x, ...patch } : x)) })))),
      removeSet: (entryId, setId) =>
        setState((s) => mapActive(s, (a) => mapEntry(a, entryId, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== setId) })))),
      updateEntry: (entryId, patch) => setState((s) => mapActive(s, (a) => mapEntry(a, entryId, (e) => ({ ...e, ...patch })))),

      finishSession: (meta) => {
        const { active } = getState();
        if (!active) return null;
        const exercises = active.exercises
          .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
          .filter((e) => e.sets.length > 0);
        const id = uid('log');
        const log: WorkoutLog = {
          id,
          sport: active.sport,
          title: meta.title || active.title,
          date: toISODate(new Date(active.startedAt)),
          startedAt: active.startedAt,
          durationMin: meta.durationMin,
          rpe: meta.rpe,
          notes: meta.notes,
          plannedId: active.plannedId,
          routineId: active.routineId,
          gym: { exercises },
        };
        setState((s) => ({
          logs: [...s.logs, log],
          active: null,
          plans: s.plans.map((p) => (p.id === active.plannedId ? { ...p, status: 'done', logId: id } : p)),
        }));
        return id;
      },
      cancelSession: () => setState({ active: null }),

      saveRoutine: (r) => {
        const id = r.id ?? uid('rt');
        setState((s) => {
          const exists = s.routines.some((x) => x.id === id);
          const routine: Routine = { ...r, id, createdAt: exists ? s.routines.find((x) => x.id === id)!.createdAt : new Date().toISOString() };
          return { routines: exists ? s.routines.map((x) => (x.id === id ? routine : x)) : [...s.routines, routine] };
        });
        return id;
      },
      deleteRoutine: (id) => setState((s) => ({ routines: s.routines.filter((r) => r.id !== id) })),
      saveCustomExercise: (e) =>
        setState((s) => {
          const list = s.customExercises.some((x) => x.id === e.id) ? s.customExercises.map((x) => (x.id === e.id ? e : x)) : [...s.customExercises, e];
          setCustomExercises(list);
          return { customExercises: list };
        }),
      deleteCustomExercise: (id) =>
        setState((s) => {
          const list = s.customExercises.filter((x) => x.id !== id);
          setCustomExercises(list);
          return { customExercises: list };
        }),
      toggleFavorite: (id) =>
        setState((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })),

      addPlan: (p) => {
        const id = uid('pl');
        setState((s) => ({ plans: [...s.plans, { status: 'planned', ...p, id }] }));
        return id;
      },
      addPlans: (ps) => setState((s) => ({ plans: [...s.plans, ...ps.map((p) => ({ ...p, id: uid('pl'), status: 'planned' as const }))] })),
      updatePlan: (id, patch) => setState((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      deletePlan: (id) => setState((s) => ({ plans: s.plans.filter((p) => p.id !== id) })),

      upsertRecovery: (r) =>
        setState((s) => ({ recovery: [...s.recovery.filter((x) => x.date !== r.date), r].sort((a, b) => a.date.localeCompare(b.date)) })),
      saveGoal: (g) => {
        const id = g.id ?? uid('goal');
        setState((s) => {
          const exists = s.goals.find((x) => x.id === id);
          const goal: Goal = { ...g, id, createdAt: exists?.createdAt ?? new Date().toISOString() };
          return { goals: exists ? s.goals.map((x) => (x.id === id ? goal : x)) : [...s.goals, goal] };
        });
      },
      deleteGoal: (id) => setState((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      joinChallenge: (id) => setState((s) => ({ challenges: [...s.challenges, { id, joinedAt: toISODate(new Date()) }] })),
      upsertFriend: (f) => {
        const exists = getState().friends.some((x) => x.id === f.id);
        setState((s) => ({ friends: exists ? s.friends.map((x) => (x.id === f.id ? f : x)) : [...s.friends, f] }));
        return exists ? 'updated' : 'added';
      },
      removeFriend: (id) => setState((s) => ({ friends: s.friends.filter((f) => f.id !== id) })),
      saveBodyScan: (b) => setState((s) => ({ bodyScans: [...s.bodyScans.filter((x) => x.id !== b.id), b].sort((x, y) => x.date.localeCompare(y.date)) })),
      deleteBodyScan: (id) => setState((s) => ({ bodyScans: s.bodyScans.filter((x) => x.id !== id) })),
      leaveChallenge: (id, joinedAt) => setState((s) => ({ challenges: s.challenges.filter((c) => !(c.id === id && c.joinedAt === joinedAt)) })),

      importData: (data) => {
        const merged = migrate(data);
        setCustomExercises(merged.customExercises);
        setState(merged);
      },
      resetAll: () => {
        setCustomExercises([]);
        setState({ ...initial, settings: getState().settings });
      },
      replaceState: (patch) => setState(patch),
    }),
    {
      name: 'athletic-os',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s): PersistedState => ({
        schemaVersion: SCHEMA_VERSION,
        profile: s.profile,
        settings: s.settings,
        logs: s.logs,
        active: s.active,
        routines: s.routines,
        customExercises: s.customExercises,
        favorites: s.favorites,
        plans: s.plans,
        recovery: s.recovery,
        goals: s.goals,
        challenges: s.challenges,
        friends: s.friends,
        bodyScans: s.bodyScans,
        demo: s.demo,
      }),
      migrate: (persisted) => migrate(persisted as PersistedState),
      onRehydrateStorage: () => (state) => {
        if (state) setCustomExercises(state.customExercises);
      },
    },
  ),
);

/** El sexo indicado manda: la silueta del avatar y de los músculos lo sigue siempre. */
const syncBody = (p: UserProfile): UserProfile => (p.sex !== 'unspecified' && p.avatar.body !== p.sex ? { ...p, avatar: { ...p.avatar, body: p.sex } } : p);

/** Normaliza datos importados o de versiones anteriores. */
export const migrate = (data: Partial<PersistedState>): PersistedState => {
  const settings = { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) };
  // Asegura que existan todos los widgets aunque vengan de una versión anterior
  const ids = new Set(settings.homeWidgets.map((w) => w.id));
  const widgets = [...settings.homeWidgets];
  DEFAULT_SETTINGS.homeWidgets.forEach((w, i) => {
    if (!ids.has(w.id)) widgets.splice(Math.min(i, widgets.length), 0, w);
  });
  settings.homeWidgets = widgets;
  // Los colores del sistema anterior de rangos musculares (con 'good') se sustituyen por los nuevos niveles
  settings.rankColors = 'good' in (settings.rankColors ?? {}) ? { ...DEFAULT_RANK_COLORS } : { ...DEFAULT_RANK_COLORS, ...settings.rankColors };
  return {
    ...initial,
    ...data,
    schemaVersion: SCHEMA_VERSION,
    settings,
    logs: Array.isArray(data.logs) ? data.logs : [],
    routines: data.routines ?? [],
    customExercises: data.customExercises ?? [],
    favorites: data.favorites ?? [],
    plans: data.plans ?? [],
    recovery: data.recovery ?? [],
    goals: data.goals ?? [],
    challenges: data.challenges ?? [],
    friends: data.friends ?? [],
    bodyScans: data.bodyScans ?? [],
    profile: data.profile ? syncBody(data.profile) : (data.profile ?? null),
  };
};

/** Convierte un plan del coach en plantilla para iniciar la sesión. */
export const planToTemplate = (plan: SessionPlan): TemplateExercise[] => plan.exercises;

// La unidad de peso sigue a los ajustes del usuario
setWeightUnit(useStore.getState().settings.weightUnit);
useStore.subscribe((s) => setWeightUnit(s.settings.weightUnit));
