import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles/index.css';

// Bloquea el zoom por pellizco (iOS ignora user-scalable=no en Safari)
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// iOS a veces deja un hueco al cerrar el teclado en la app instalada: recolocamos la vista
document.addEventListener('focusout', (e) => {
  const t = e.target as HTMLElement | null;
  if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) {
    setTimeout(() => {
      // la página debe estar siempre en su sitio; solo se desplaza el contenedor interno
      window.scrollTo({ top: 0 });
    }, 60);
  }
});
