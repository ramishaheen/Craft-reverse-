// Exposure model: exposure values, metering, auto exposure, white balance colour cast and noise.
// EV here is the ISO 100 exposure value: EV = log2(N² / t).

import { SHUTTERS, ISOS, VIDEO, ND } from './data.js';

const log2 = Math.log2;

/** EV a camera setting needs (scene EV at which it exposes correctly). */
export const cameraEv = (n, t, iso) => log2((n * n) / t) - log2(iso / 100);

/** Shutter time that exposes a scene of `ev` correctly at aperture n and ISO. */
export const shutterFor = (ev, n, iso) => (n * n) / 2 ** (ev + log2(iso / 100));

/** Closest value in a list on a logarithmic scale (stops). */
export function nearestLog(list, v) {
  return list.reduce((best, x) => (Math.abs(log2(x / v)) < Math.abs(log2(best / v)) ? x : best));
}

/** Readable shutter speed: 1/500, 1/125, 2". */
export function fmtShutter(t) {
  if (t >= 1) return `${Math.round(t * 10) / 10}"`;
  const d = 1 / t;
  return `1/${d >= 100 ? Math.round(d / 5) * 5 : Math.round(d)}`;
}

/** ISO choices a profile allows (its minimum first). */
export const isoChoices = (minIso = 100) => [...new Set([minIso, ...ISOS.filter(i => i >= minIso)])];

/** ND filter with at least `stops` (within 0.15), or the strongest one. */
export function ndFor(stops) {
  const fixed = ND.filter(x => x.id !== 'vnd' && x.id !== 'none');
  if (stops <= 0.15) return ND[0];
  return fixed.find(x => x.stops >= stops - 0.15) ?? fixed[fixed.length - 1];
}

/** Auto ISO for video: the ISO that exposes correctly, kept between the profile minimum and 25600. */
export const AUTO_ISO_MAX = 25600;
export function autoIso(sceneEv, n, t, minIso = 100) {
  const want = 100 * 2 ** (cameraEv(n, t, 100) - sceneEv);
  const iso = Math.min(AUTO_ISO_MAX, Math.max(minIso, want));
  const third = Math.round(log2(iso / 100) * 3) / 3; // displayed in 1/3-stop steps
  return { iso, display: Math.round((100 * 2 ** third) / 10) * 10, atLimit: Math.abs(iso - want) > 1e-6 };
}

/** Video shutter speeds that fit a frame rate (no slower than one frame). */
export const videoShutters = (sys, fps) => VIDEO[sys].shutters.filter(t => t <= 1 / fps + 1e-9);

/** The shutter closest to the 180° rule (1 / (2 × fps)). */
export function shutter180(sys, fps) {
  const ideal = 1 / (2 * fps);
  return nearestLog(videoShutters(sys, fps), ideal);
}

/** True when the shutter spans a whole number of half mains cycles (no flicker under mains light). */
export function flickerSafe(t, hz) {
  const cycles = t * 2 * hz;
  return cycles >= 0.98 && Math.abs(cycles - Math.round(cycles)) < 0.03;
}

/** Colour temperature the camera balances for. Auto follows the light three quarters of the way from 5200 K. */
export function wbKelvin(mode, lightK, manualK) {
  switch (mode) {
    case 'daylight': return 5500;
    case 'cloudy': return 6500;
    case 'tungsten': return 3200;
    case 'kelvin': return manualK;
    default: return 5200 + (lightK - 5200) * 0.75;
  }
}

/** Approximate RGB (0–255) of a black body at temperature k (curve fit, 1000–40000 K). */
export function kelvinRgb(k) {
  const t = k / 100;
  const c = v => Math.min(255, Math.max(0, v));
  const r = t <= 66 ? 255 : c(329.698727446 * (t - 60) ** -0.1332047592);
  const g = t <= 66 ? c(99.4708025861 * Math.log(t) - 161.1195681661) : c(288.1221695283 * (t - 60) ** -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : c(138.5177312231 * Math.log(t - 10) - 305.0447927307);
  return [r, g, b];
}

/** Per-channel gain from light colour vs white-balance setting, normalised to keep brightness. */
export function colourCast(lightK, wbK) {
  const a = kelvinRgb(lightK), b = kelvinRgb(wbK);
  const g = [0, 1, 2].map(i => (a[i] + 1) / (b[i] + 1));
  const lum = 0.2126 * g[0] + 0.7152 * g[1] + 0.0722 * g[2];
  return g.map(v => v / lum);
}

/** Grain strength from ISO: more with higher ISO and smaller sensors. */
export const noiseFor = (iso, crop) => Math.min(0.45, Math.max(0, log2(iso / 100)) * 0.045 * Math.sqrt(crop));

/**
 * Work out everything exposure-related from the settings.
 * s: { sceneEv, intensity, nd, vnd, cpl, mode, shutter, iso, video, autoIsoOn, vShutter, minIso, n }
 */
export function evaluate(s) {
  const ndStops = s.nd === 'vnd' ? s.vnd : (ND.find(x => x.id === s.nd)?.stops ?? 0);
  const filterLoss = ndStops + (s.cpl ? 1.5 : 0);
  const ev = s.sceneEv + s.intensity - filterLoss; // light reaching the sensor, as an ISO 100 EV
  let t;
  if (s.video) t = s.vShutter;
  else if (s.mode === 'A') t = Math.min(30, Math.max(1 / 8000, shutterFor(ev, s.n, Math.max(s.iso, s.minIso))));
  else t = s.shutter;
  const auto = autoIso(ev, s.n, t, s.minIso);
  const useAuto = s.video && s.autoIsoOn;
  const iso = useAuto ? auto.iso : Math.max(s.iso, s.minIso);
  const delta = ev - cameraEv(s.n, t, iso); // + = brighter than correct
  return { ndStops, filterLoss, ev, t, iso, isoLabel: useAuto ? `AUTO ${auto.display}` : String(iso), autoAtLimit: useAuto && auto.atLimit, autoDisplay: auto.display, delta };
}

/**
 * "Expose correctly": returns the settings to change.
 * Photo (M): pick the shutter, adding ND when even 1/8000 is too slow.
 * Video: keep the 180° shutter and pick the ND (and ISO when it is not automatic).
 */
export function exposeCorrectly(s) {
  const base = s.sceneEv + s.intensity - (s.cpl ? 1.5 : 0);
  if (s.video) {
    const extra = base - cameraEv(s.n, s.vShutter, 100);
    const nd = ndFor(extra);
    const out = { nd: nd.id };
    if (!s.autoIsoOn) out.iso = nearestLog(isoChoices(s.minIso), 100 * 2 ** (nd.stops - extra));
    return out;
  }
  const current = s.nd === 'vnd' ? s.vnd : (ND.find(x => x.id === s.nd)?.stops ?? 0);
  let ev = base - current;
  let t = shutterFor(ev, s.n, Math.max(s.iso, s.minIso));
  const out = {};
  if (t < 1 / 8000) {
    const nd = ndFor(log2(1 / 8000 / t) + current);
    out.nd = nd.id;
    ev = base - nd.stops;
    t = shutterFor(ev, s.n, Math.max(s.iso, s.minIso));
  }
  out.shutter = nearestLog(SHUTTERS, t);
  return out;
}
