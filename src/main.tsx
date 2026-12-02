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
      resetPage();
    }, 60);
  }
});

const resetPage = () => {
  window.scrollTo({ top: 0 });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
};
// Al cerrar el teclado (la vista recupera su altura) la app vuelve a su sitio
let fullH = window.visualViewport?.height ?? window.innerHeight;
window.visualViewport?.addEventListener('resize', () => {
  const h = window.visualViewport!.height;
  if (h >= fullH - 1) resetPage();
  fullH = Math.max(fullH, h);
});
window.addEventListener('orientationchange', () => setTimeout(resetPage, 300));
