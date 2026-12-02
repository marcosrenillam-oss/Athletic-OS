import type { PhysiqueRatios } from '@/domain/types';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';

/**
 * Medición de la silueta en una foto, TODO en el propio móvil:
 *  1) MediaPipe Pose (modelo libre de Google, incluido en la app) localiza 33 puntos del cuerpo
 *     y separa la silueta del fondo.
 *  2) Medimos anchuras de la silueta en hombros, cintura, cadera, brazo, antebrazo, muslo y
 *     gemelo, y las dividimos por la altura de la persona en la foto.
 * La foto no sale del dispositivo. El modelo se descarga una vez y queda guardado.
 */

let landmarker: Promise<PoseLandmarker> | null = null;

const base = () => new URL('mediapipe/', document.baseURI).href;

export const loadAnalyzer = () => {
  if (!landmarker) {
    landmarker = (async () => {
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(base().replace(/\/$/, ''));
      const make = (delegate: 'GPU' | 'CPU') =>
        PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: `${base()}pose_landmarker_full.task`, delegate },
          runningMode: 'IMAGE',
          numPoses: 1,
          outputSegmentationMasks: true,
        });
      try {
        return await make('GPU');
      } catch {
        return await make('CPU');
      }
    })();
    landmarker.catch(() => (landmarker = null));
  }
  return landmarker;
};

export interface Pt {
  x: number;
  y: number;
  v: number;
}
export interface MeasureLine {
  a: [number, number];
  b: [number, number];
  key: string;
}
export interface PoseMeasurement {
  ratios: PhysiqueRatios;
  reliable: Partial<Record<keyof PhysiqueRatios, boolean>>;
  warnings: string[];
  lines: MeasureLine[];
  points: Pt[];
  heightPx: number;
  width: number;
  height: number;
}

export class PhotoError extends Error {}

/** Reduce la foto a un tamaño manejable y la dibuja en un canvas. */
export const imageToCanvas = async (file: Blob, max = 1280): Promise<HTMLCanvasElement> => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
};

const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, v: Math.min(a.v, b.v) });

export const measurePose = async (canvas: HTMLCanvasElement): Promise<PoseMeasurement> => {
  const lm = await loadAnalyzer();
  const res = lm.detect(canvas);
  const pose = res.landmarks[0];
  const maskObj = res.segmentationMasks?.[0];
  if (!pose || !maskObj) {
    maskObj?.close();
    throw new PhotoError('No se ve a ninguna persona en la foto.');
  }
  const W = maskObj.width;
  const H = maskObj.height;
  const mask = maskObj.getAsFloat32Array().slice();
  maskObj.close();
  const on = (x: number, y: number) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    return xi >= 0 && yi >= 0 && xi < W && yi < H && mask[yi * W + xi] > 0.5;
  };
  const P = pose.map((p) => ({ x: p.x * W, y: p.y * H, v: p.visibility ?? 1 }));
  const warnings: string[] = [];

  const key = [11, 12, 23, 24, 25, 26, 27, 28];
  if (key.some((i) => P[i].v < 0.5)) throw new PhotoError('Tiene que verse el cuerpo entero, de la cabeza a los pies.');
  const sL = P[11], sR = P[12], hL = P[23], hR = P[24];
  const midS = lerp(sL, sR, 0.5);
  const midH = lerp(hL, hR, 0.5);
  const torso = Math.hypot(midH.x - midS.x, midH.y - midS.y);
  const shoulderJoint = Math.hypot(sL.x - sR.x, sL.y - sR.y);
  if (shoulderJoint / torso < 0.45) throw new PhotoError('Ponte de frente a la cámara (no de lado).');
  // De pie: rodillas y tobillos por debajo de la cadera y piernas estiradas
  const legLen = (Math.min(P[27].y, P[28].y) - midH.y) / torso;
  if (!(P[25].y > midH.y && P[26].y > midH.y && legLen > 1.1)) throw new PhotoError('Hazte la foto de pie, con las piernas rectas.');
  if (Math.abs(Math.atan2(midH.x - midS.x, midH.y - midS.y)) > 0.3) warnings.push('El cuerpo está inclinado: ponte recto para medir mejor.');

  // Altura en la foto: de lo alto de la cabeza (silueta) a los talones
  const nose = P[0];
  let top = nose.y;
  for (let y = Math.max(0, Math.round(nose.y)); y >= 0; y--) {
    let any = false;
    for (let dx = -torso * 0.15; dx <= torso * 0.15; dx += 2) if (on(nose.x + dx, y)) any = true;
    if (!any) break;
    top = y;
  }
  const bottom = Math.max(P[29].y, P[30].y, P[31].y, P[32].y, P[27].y, P[28].y);
  if (top <= 1) warnings.push('La cabeza toca el borde de la foto: deja algo de margen arriba.');
  if (bottom >= H - 2) throw new PhotoError('Los pies se salen de la foto: aléjate un poco.');
  const heightPx = bottom - top;
  if (heightPx < H * 0.45) warnings.push('Sales pequeño en la foto: acércate para que ocupes casi toda la altura.');

  // Brazos: para saber si tocan el cuerpo en una fila
  const armX = (side: 'L' | 'R', y: number): number | null => {
    const [s, e, w] = side === 'L' ? [P[11], P[13], P[15]] : [P[12], P[14], P[16]];
    const segs: [Pt, Pt][] = [[s, e], [e, w]];
    for (const [a, b] of segs) if ((y - a.y) * (y - b.y) <= 0 && a.y !== b.y) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
    return null;
  };
  const centerAt = (y: number) => midS.x + ((midH.x - midS.x) * (y - midS.y)) / (midH.y - midS.y || 1);
  /** Anchura del tronco en una fila; null si un brazo está pegado al cuerpo. */
  const rowWidth = (y: number, checkArms: boolean) => {
    const cx = centerAt(y);
    if (!on(cx, y)) return null;
    let x0 = cx;
    let x1 = cx;
    while (on(x0 - 1, y)) x0--;
    while (on(x1 + 1, y)) x1++;
    if (checkArms) {
      const aL = armX('L', y);
      const aR = armX('R', y);
      const lo = Math.min(aL ?? Infinity, aR ?? Infinity);
      const hi = Math.max(aL ?? -Infinity, aR ?? -Infinity);
      if ((Number.isFinite(lo) && x0 <= lo) || (Number.isFinite(hi) && x1 >= hi)) return { w: x1 - x0, x0, x1, merged: true };
    }
    return { w: x1 - x0, x0, x1, merged: false };
  };
  const lines: MeasureLine[] = [];
  const scan = (y0: number, y1: number, pick: 'max' | 'min', checkArms: boolean, keyName: string) => {
    let best: { w: number; x0: number; x1: number; y: number } | null = null;
    let merged = 0;
    let total = 0;
    for (let y = Math.round(y0); y <= y1; y += 2) {
      const r = rowWidth(y, checkArms);
      if (!r) continue;
      total++;
      if (r.merged) {
        merged++;
        continue;
      }
      if (!best || (pick === 'max' ? r.w > best.w : r.w < best.w)) best = { ...r, y };
    }
    if (best) lines.push({ a: [best.x0, best.y], b: [best.x1, best.y], key: keyName });
    return { w: best?.w ?? 0, ok: !!best && merged < total * 0.6 };
  };

  // Anchura perpendicular a un segmento (brazo, muslo, gemelo)
  const across = (a: Pt, b: Pt, t: number, maxSide: number, keyName: string) => {
    const p = lerp(a, b, t);
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const walk = (dir: 1 | -1) => {
      let d = 0;
      while (d < maxSide && on(p.x + nx * (d + 1) * dir, p.y + ny * (d + 1) * dir)) d++;
      return d;
    };
    if (!on(p.x, p.y)) return { w: 0, ok: false };
    const d1 = walk(1);
    const d2 = walk(-1);
    // Si un lado choca con el cuerpo, el eje del hueso está en el centro: duplicamos el lado libre
    const hit1 = d1 >= maxSide;
    const hit2 = d2 >= maxSide;
    const w = hit1 && hit2 ? 0 : hit1 ? 2 * d2 : hit2 ? 2 * d1 : d1 + d2;
    lines.push({ a: [p.x + nx * (hit1 ? d2 : d1), p.y + ny * (hit1 ? d2 : d1)], b: [p.x - nx * (hit2 ? d1 : d2), p.y - ny * (hit2 ? d1 : d2)], key: keyName });
    return { w, ok: w > 0 && !(hit1 && hit2) };
  };

  const sh = scan(midS.y - torso * 0.02, midS.y + torso * 0.2, 'max', false, 'shoulders');
  const wa = scan(midS.y + torso * 0.5, midH.y - torso * 0.08, 'min', true, 'waist');
  const hi = scan(midH.y - torso * 0.08, midH.y + torso * 0.22, 'max', true, 'hips');
  const side = shoulderJoint * 0.45;
  const armL = across(P[11], P[13], 0.5, side, 'arm');
  const armR = across(P[12], P[14], 0.5, side, 'arm');
  const foreL = across(P[13], P[15], 0.3, side * 0.8, 'forearm');
  const foreR = across(P[14], P[16], 0.3, side * 0.8, 'forearm');
  const legSide = Math.abs(hL.x - hR.x) * 0.9;
  const thighL = across(P[23], P[25], 0.38, legSide, 'thigh');
  const thighR = across(P[24], P[26], 0.38, legSide, 'thigh');
  const calfL = across(P[25], P[27], 0.3, legSide * 0.8, 'calf');
  const calfR = across(P[26], P[28], 0.3, legSide * 0.8, 'calf');

  if (!wa.ok) warnings.push('Separa un poco los brazos del cuerpo para medir bien la cintura.');
  const avg = (a: { w: number; ok: boolean }, b: { w: number; ok: boolean }) => (a.ok && b.ok ? (a.w + b.w) / 2 : a.ok ? a.w : b.ok ? b.w : 0);
  const n = (v: number) => Math.round((v / heightPx) * 10000) / 10000;
  const deg = (a: Pt, b: Pt) => Math.round(((Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 180) / Math.PI) * 10) / 10;

  const ratios: PhysiqueRatios = {
    shoulders: n(sh.w),
    waist: n(wa.w),
    hips: n(hi.w),
    arm: n(avg(armL, armR)),
    forearm: n(avg(foreL, foreR)),
    thigh: n(avg(thighL, thighR)),
    calf: n(avg(calfL, calfR)),
    armL: armL.ok ? n(armL.w) : 0,
    armR: armR.ok ? n(armR.w) : 0,
    thighL: thighL.ok ? n(thighL.w) : 0,
    thighR: thighR.ok ? n(thighR.w) : 0,
    calfL: calfL.ok ? n(calfL.w) : 0,
    calfR: calfR.ok ? n(calfR.w) : 0,
    shoulderTilt: deg(sR, sL),
    hipTilt: deg(hR, hL),
  };
  const reliable: PoseMeasurement['reliable'] = {
    shoulders: sh.ok,
    waist: wa.ok,
    hips: hi.ok,
    arm: armL.ok || armR.ok,
    forearm: foreL.ok || foreR.ok,
    thigh: thighL.ok || thighR.ok,
    calf: calfL.ok || calfR.ok,
  };
  return { ratios, reliable, warnings, lines, points: P, heightPx, width: W, height: H };
};

/** Miniatura pequeña para el historial (solo se guarda si el usuario lo elige). */
export const thumbnail = (canvas: HTMLCanvasElement, h = 220) => {
  const k = h / canvas.height;
  const c = document.createElement('canvas');
  c.width = Math.round(canvas.width * k);
  c.height = h;
  c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
};
