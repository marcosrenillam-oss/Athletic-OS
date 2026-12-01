import { useEffect, useState } from 'react';
import { fmtDuration } from '@/utils/format';

export const useNow = (ms = 1000) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
};

export const useElapsed = (startedAt?: string) => {
  const now = useNow();
  if (!startedAt) return '';
  return fmtDuration((now - new Date(startedAt).getTime()) / 1000);
};
