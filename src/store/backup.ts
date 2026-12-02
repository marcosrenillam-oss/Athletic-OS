import type { PersistedState } from '@/domain/types';
import { migrate, SCHEMA_VERSION, useStore } from './store';
import { today } from '@/utils/date';

const EXPORT_KIND = 'athletic-os-backup';

export const exportData = () => {
  const s = useStore.getState();
  const data: PersistedState = {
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
  };
  const blob = new Blob([JSON.stringify({ kind: EXPORT_KIND, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `athletic-os-${today()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const parseBackup = (text: string): PersistedState => {
  const json = JSON.parse(text);
  const data = json?.kind === EXPORT_KIND ? json.data : json;
  if (!data || typeof data !== 'object' || !Array.isArray(data.logs)) throw new Error('El archivo no es una copia de seguridad válida de ATHLETIC OS.');
  return migrate(data);
};

export const importData = async (file: File) => {
  const text = await file.text();
  const data = parseBackup(text);
  useStore.getState().importData(data);
  return data;
};

/** Pide al navegador que no borre los datos locales (especialmente útil en iOS). */
export const requestPersistentStorage = async () => {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* sin soporte */
  }
  return false;
};
