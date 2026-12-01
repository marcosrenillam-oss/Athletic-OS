import type { SportId } from '@/domain/types';
import { photoUrl } from '@/components/Art';

/**
 * Tarjetas para compartir (1080×1350) con la foto del deporte de fondo.
 * Se comparten con el menú nativo del móvil; si no es posible, se descargan.
 */

export interface ShareCard {
  sport?: SportId;
  eyebrow: string;
  title: string;
  stats: [string, string][];
  footer?: string;
  accent?: string;
}

const loadImg = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });

export const renderCard = async (c: ShareCard): Promise<Blob> => {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  try {
    await document.fonts.ready;
  } catch {
    /* sin API de fuentes */
  }
  g.fillStyle = '#050608';
  g.fillRect(0, 0, W, H);
  const img = c.sport ? await loadImg(photoUrl(c.sport)) : null;
  if (img) {
    const s = Math.max(W / img.width, (H * 0.62) / img.height);
    const iw = img.width * s;
    const ih = img.height * s;
    g.drawImage(img, (W - iw) / 2, 0, iw, ih);
  }
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(5,6,8,0.25)');
  grad.addColorStop(0.42, 'rgba(5,6,8,0.55)');
  grad.addColorStop(0.62, 'rgba(5,6,8,1)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  const display = "'Barlow Semi Condensed', 'Inter Variable', sans-serif";
  g.fillStyle = '#e6e9ef';
  g.font = `italic 800 44px ${display}`;
  g.fillText('ATHLETIC OS', 72, 110);

  g.fillStyle = c.accent ?? '#a6ee4a';
  g.font = `700 40px 'Inter Variable', sans-serif`;
  g.fillText(c.eyebrow.toUpperCase(), 72, 720);

  g.fillStyle = '#ffffff';
  g.font = `700 104px ${display}`;
  const words = c.title.split(' ');
  let line = '';
  let y = 830;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > W - 144 && line) {
      g.fillText(line, 72, y);
      line = w;
      y += 100;
    } else line = t;
  }
  g.fillText(line, 72, y);

  const top = y + 60;
  const cols = 2;
  // Máximo 4 datos (2 filas) para que el pie nunca se solape
  c.stats.slice(0, 4).forEach(([label, value], i) => {
    const x = 72 + (i % cols) * ((W - 144) / cols);
    const yy = top + Math.floor(i / cols) * 150;
    g.fillStyle = '#ffffff';
    g.font = `700 76px ${display}`;
    g.fillText(value, x, yy + 70);
    g.fillStyle = '#9aa1b2';
    g.font = `500 34px 'Inter Variable', sans-serif`;
    g.fillText(label, x, yy + 116);
  });

  g.fillStyle = '#7d8294';
  g.font = `500 30px 'Inter Variable', sans-serif`;
  g.fillText(c.footer ?? location.host, 72, H - 48);
  return new Promise((res) => cv.toBlob((b) => res(b!), 'image/png'));
};

/** Comparte una tarjeta. Devuelve cómo se ha compartido. */
export const shareCard = async (c: ShareCard, text: string): Promise<'shared' | 'downloaded' | 'cancelled'> => {
  const blob = await renderCard(c);
  const file = new File([blob], 'athletic-os.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled';
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'athletic-os.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
};

/** Comparte un enlace o texto; si no hay menú nativo, lo copia al portapapeles. */
export const shareLink = async (title: string, text: string, url: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> => {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
};
