/**
 * Ajuste de la pantalla en la app instalada del iPhone.
 *
 * iOS tiene fallos conocidos en las web apps a pantalla completa:
 *  - El alto de la vista (100%, inset: 0) puede quedarse más corto que la pantalla real,
 *    y todo lo anclado abajo (barra de menú, hojas) se ve "subido" con un hueco debajo.
 *  - En algunas versiones env(safe-area-inset-*) devuelve 0 y el contenido se mete
 *    bajo la hora y la batería.
 *
 * Solución: medimos el alto real de la pantalla y lo usamos en píxeles (--app-h);
 * lo que falte respecto a la vista se compensa en los elementos fijos (--app-gap).
 * Si las zonas seguras llegan a 0, usamos las medidas de cada modelo de iPhone.
 */

const isIPhone = /iPhone|iPod/.test(navigator.userAgent);
const standalone = () => (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;

/** Barra de estado de cada iPhone en vertical (pt), por tamaño de pantalla. */
const TOP_BY_SCREEN: Record<string, number> = {
  '320x568': 20,
  '375x667': 20,
  '414x736': 20,
  '375x812': 50,
  '414x896': 48,
  '390x844': 47,
  '428x926': 47,
  '393x852': 59,
  '430x932': 59,
  '402x874': 62,
  '440x956': 62,
  '420x912': 62,
};

let probe: HTMLDivElement | null = null;
const measureInsets = () => {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
};

export const fitViewport = () => {
  const root = document.documentElement;
  const portrait = window.innerHeight >= window.innerWidth;
  const sw = Math.min(screen.width, screen.height);
  const sh = Math.max(screen.width, screen.height);
  const full = isIPhone && standalone() && portrait;
  // En la app instalada la vista ocupa toda la pantalla: usamos su alto real
  const h = full ? Math.max(window.innerHeight, sh) : window.innerHeight;
  root.style.setProperty('--app-h', `${h}px`);
  root.style.setProperty('--app-gap', `${Math.max(0, h - window.innerHeight)}px`);

  if (full) {
    const { top, bottom } = measureInsets();
    const notch = sh >= 812;
    if (top === 0) root.style.setProperty('--sa-t', `${TOP_BY_SCREEN[`${sw}x${sh}`] ?? (notch ? 50 : 20)}px`);
    else root.style.removeProperty('--sa-t');
    if (bottom === 0 && notch) root.style.setProperty('--sa-b', '34px');
    else root.style.removeProperty('--sa-b');
  }
  // La página nunca debe quedar desplazada: solo se mueve el contenido interior
  if (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop) {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }
};

export const installViewport = () => {
  fitViewport();
  let t = 0;
  const later = () => {
    clearTimeout(t);
    t = window.setTimeout(fitViewport, 120);
  };
  window.addEventListener('resize', later);
  window.addEventListener('orientationchange', () => setTimeout(fitViewport, 350));
  window.addEventListener('pageshow', fitViewport);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && fitViewport());
  window.visualViewport?.addEventListener('resize', later);
  // Solo vertical: donde el sistema lo permite (Android/escritorio instalado) se bloquea el giro
  const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  if (standalone() && so?.lock) so.lock('portrait').catch(() => {});
};
