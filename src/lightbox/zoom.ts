export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const DOUBLE_TAP_SCALE = 2.5;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Keep a zoomed image from being dragged entirely out of the stage. */
export function clampPan(tx: number, ty: number, scale: number, w: number, h: number) {
  const maxX = (w * (scale - 1)) / 2;
  const maxY = (h * (scale - 1)) / 2;
  return { tx: clamp(tx, -maxX, maxX), ty: clamp(ty, -maxY, maxY) };
}

/** Zoom to `next` around a point (relative to the stage centre) so that point stays put. */
export function zoomAround(
  scale: number,
  tx: number,
  ty: number,
  next: number,
  px: number,
  py: number,
  w: number,
  h: number,
) {
  const s = clamp(next, MIN_SCALE, MAX_SCALE);
  const ratio = s / scale;
  const nx = px - (px - tx) * ratio;
  const ny = py - (py - ty) * ratio;
  if (s === MIN_SCALE) return { scale: s, tx: 0, ty: 0 };
  return { scale: s, ...clampPan(nx, ny, s, w, h) };
}
