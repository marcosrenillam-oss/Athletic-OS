import { useMemo } from 'react';
import { useStore } from '@/store/store';
import { computeMuscleLevels } from '@/engine/levels';

/** Niveles por músculo del sistema de medición (fuerza, resistencia y foto). */
export const useLevels = () => {
  const logs = useStore((s) => s.logs);
  const profile = useStore((s) => s.profile);
  const scans = useStore((s) => s.bodyScans);
  return useMemo(() => computeMuscleLevels(logs, profile, scans), [logs, profile, scans]);
};
