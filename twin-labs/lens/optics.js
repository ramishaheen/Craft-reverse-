// Thin-lens depth-of-field maths. All lengths in millimetres unless a name says otherwise.

import { SCENE_MAX } from './data.js';

/** Hyperfocal distance H = f + f² / (N·c). */
export const hyperfocal = (f, n, coc) => f + (f * f) / (n * coc);

/**
 * Depth of field for focal length f, aperture n, circle of confusion coc, focus distance s.
 * Returns raw near/far limits plus the values clamped to the diagram's range.
 */
export function depthOfField({ f, n, coc, s }) {
  const H = hyperfocal(f, n, coc);
  const near = (H * s) / (H + (s - f));
  const far = (H * s) / (H - (s - f)); // negative or huge once s reaches H: sharp to infinity
  const farInfinite = far <= 0 || far > SCENE_MAX;
  const nearC = clamp(near, 0, SCENE_MAX);
  let farC = clamp(far, 0, SCENE_MAX);
  if (farC < nearC) farC = SCENE_MAX;
  return { H, near, far, nearC, farC, total: farC - nearC, farInfinite };
}

/** Vertical angle of view in degrees for a sensor height (mm) and focal length (mm). */
export const verticalFov = (sensorH, f) => (2 * Math.atan(sensorH / 2 / f) * 180) / Math.PI;

/**
 * Diameter of the blur disc on the sensor (mm) for an object at distance d when the lens is
 * focused at s. Zero when inside the circle of confusion.
 */
export function blurDisc({ f, n, coc, s }, d) {
  if (s <= f || d <= 0) return 0;
  const c = (f * f * Math.abs(d - s)) / (n * d * (s - f));
  return c <= coc ? 0 : c;
}

/** Aperture where diffraction starts to cost sharpness on this sensor (Airy disc ≈ CoC). */
export const diffractionLimit = coc => coc / 0.001342;

/** Scene class from the total depth of field (mm). */
export function sceneClass(totalMm) {
  const ft = totalMm / 304.8;
  if (ft < 0.5) return 'macro';
  if (ft < 3) return 'portrait';
  if (ft < 10) return 'group';
  if (ft < 30) return 'street';
  return 'landscape';
}

/** Format a length (mm) in the chosen unit system. Metric is shown in centimetres. */
export function fmtLen(mm, system, digits = 0) {
  if (!Number.isFinite(mm)) return '∞';
  if (system === 'imperial') {
    const inches = mm / 25.4;
    let ft = Math.floor(inches / 12);
    let rest = inches - ft * 12;
    if (Number(rest.toFixed(digits)) >= 12) { ft += 1; rest = 0; }
    return `${ft}' ${rest.toFixed(digits)}"`;
  }
  return `${(mm / 10).toFixed(digits)} cm`;
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
