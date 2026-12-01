import { useEffect } from 'react';
import { useStore } from '@/store/store';

/** Aplica el tema elegido (o el del sistema) y lo recuerda para evitar parpadeos al abrir. */
export const useTheme = () => {
  const theme = useStore((s) => s.settings.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const t = theme === 'system' ? (mq.matches ? 'light' : 'dark') : theme;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#eef0f4' : '#06070a');
      try {
        localStorage.setItem('aos-theme', theme === 'system' ? '' : t);
      } catch {
        /* almacenamiento no disponible */
      }
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
};
