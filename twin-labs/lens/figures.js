// Hand-drawn SVG figures for the diagram and the monitor, built from simple shapes.
// Subjects face left (towards the camera), feet at y = 0, units are centimetres after scaling.
// Each drawing is made on a 100-unit-tall grid and scaled to the real height.

const pts = p => p.map(([x, y]) => `${x},${y}`).join(' ');
/** A limb: a thick round-capped polyline in the group's stroke colour. */
const limb = (p, w) => `<polyline points="${pts(p)}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const ellipse = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;

const HUMAN = [
  circle(0, -92.5, 6.8), ellipse(-6.3, -92, 2, 1.6), ellipse(2.6, -94.6, 5.4, 4.6),
  limb([[0.5, -86], [0.5, -81]], 4.5),
  '<path d="M-6,-81 C-8,-70 -7,-60 -6,-50 L6.5,-50 C7,-60 8,-72 6,-81 Q0,-83 -6,-81Z"/>',
  limb([[-2, -51], [-3.5, -27], [-3, -3]], 6.5), limb([[3, -51], [5, -27], [7, -3]], 6.5),
  limb([[-3, -1.8], [-9, -1.8]], 3.6), limb([[7, -1.8], [1, -1.8]], 3.6),
  limb([[0, -78], [-2, -63], [-6, -52]], 4.5),
].join('');

const DESK = [
  '<rect x="-62" y="-57" width="40" height="3" rx="1"/>',
  limb([[-58, -55], [-58, -0.5]], 2.5), limb([[-26, -55], [-26, -0.5]], 2.5),
  limb([[-50, -58.5], [-36, -58.5]], 2), limb([[-37, -59], [-32, -75]], 2),
  limb([[-4, -44], [16, -44]], 3), limb([[16, -44], [19, -80]], 3), limb([[6, -44], [6, -1]], 2.5), limb([[0, -0.8], [12, -0.8]], 1.6),
  limb([[8, -48], [-12, -48]], 9), limb([[-12, -48], [-13, -3]], 6.5), limb([[-13, -1.8], [-20, -1.8]], 3.6),
  '<path d="M1,-82 C-1,-70 0,-58 2,-48 L14,-47 C14,-60 13,-72 12,-82 Q6,-85 1,-82Z"/>',
  limb([[6, -84], [5, -88]], 4.5), circle(4, -93, 6.8), ellipse(-2.4, -92.5, 2, 1.6), ellipse(6.6, -95, 5.4, 4.6),
  limb([[6, -80], [0, -62], [-16, -60]], 4.5),
].join('');

const DOG = [
  ellipse(8, -55, 30, 14), ellipse(-12, -56, 12, 13),
  limb([[-16, -62], [-27, -78]], 13),
  circle(-29, -82, 10.5), ellipse(-40, -78, 8.5, 5.5), circle(-48, -79.5, 2.3),
  '<path d="M-27,-90 L-21,-100 L-17,-86 Z"/>',
  limb([[-14, -48], [-15, -22], [-14, -2]], 6.5), limb([[-4, -47], [-2, -22], [-2, -2]], 6.5),
  limb([[22, -48], [25, -26], [21, -2]], 6.5), limb([[31, -50], [36, -28], [32, -2]], 6.5),
  limb([[-14, -1.5], [-19, -1.5]], 3), limb([[-2, -1.5], [-7, -1.5]], 3),
  limb([[21, -1.5], [16, -1.5]], 3), limb([[32, -1.5], [27, -1.5]], 3),
  limb([[36, -62], [44, -72], [47, -84]], 4),
].join('');

/** SVG markup for a subject of real height h (cm). */
export function subjectSvg(id, hCm) {
  const k = hCm / 100;
  const body = id === 'human' ? HUMAN : id === 'desk' ? DESK : DOG;
  return `<g transform="scale(${k})">${body}</g>`;
}

/** Approximate horizontal extent of a subject drawing (in 100-unit grid) — for the AF box. */
export const SUBJECT_SPAN = { human: [-10, 10], desk: [-62, 22], smallDog: [-50, 49], mediumDog: [-50, 49], largeDog: [-50, 49] };

// Photographers face right. Camera heights (lens centre) in cm for each pose.
const CAM = (x, y) => `<rect x="${x}" y="${y}" width="8" height="6.5" rx="1"/><rect x="${x + 7.5}" y="${y + 1}" width="6" height="4.5" rx=".6"/>`;
const POSES = {
  stand: [
    circle(-1, -92.5, 6.8), CAM(3, -95.5),
    limb([[-1.5, -86], [-1.5, -81]], 4.5),
    '<path d="M-7,-81 C-9,-70 -8,-60 -6,-50 L6,-50 C7,-60 6,-72 5,-81 Q-1,-83 -7,-81Z"/>',
    limb([[-1, -79], [4, -82], [8, -89]], 4.5), limb([[-2, -79], [10, -80], [13, -90]], 4.2),
    limb([[-3, -51], [-9, -27], [-14, -3]], 6.5), limb([[2, -51], [7, -27], [9, -3]], 6.5),
    limb([[-14, -1.8], [-8, -1.8]], 3.6), limb([[9, -1.8], [15, -1.8]], 3.6),
  ].join(''),
  kneel: [
    circle(-1, -71.5, 6.8), CAM(3, -74.5),
    limb([[-1.5, -65], [-1.5, -60]], 4.5),
    '<path d="M-7,-60 C-9,-50 -8,-40 -6,-30 L6,-30 C7,-40 6,-52 5,-60 Q-1,-62 -7,-60Z"/>',
    limb([[-1, -58], [4, -61], [8, -68]], 4.5), limb([[-2, -58], [10, -59], [13, -69]], 4.2),
    limb([[-3, -31], [-6, -3], [-22, -2.5]], 6.5), limb([[3, -31], [16, -30], [15, -3]], 6.5),
    limb([[15, -1.8], [21, -1.8]], 3.6),
  ].join(''),
  prone: [
    limb([[-78, -6], [-46, -8]], 8), limb([[-78, -3], [-46, -5]], 7.5),
    ellipse(-25, -10.5, 22, 9), circle(1, -17, 6.8), CAM(4, -19),
    limb([[-12, -13], [-3, -2.5], [7, -13]], 4.5),
  ].join(''),
};
const POSE_SCALE = 1.78;
/** Lens centre (x, height) in cm for each pose. */
export const POSE_LENS = {
  stand: { x: 17.5 * POSE_SCALE, y: 92.25 * POSE_SCALE },
  kneel: { x: 17.5 * POSE_SCALE, y: 71.25 * POSE_SCALE },
  prone: { x: 17.5 * POSE_SCALE, y: 15.75 * POSE_SCALE },
};
export function photographerSvg(pose) {
  return `<g transform="scale(${POSE_SCALE})">${POSES[pose] || POSES.stand}</g>`;
}

/** A short ultra-wide lens with a bulging front element. */
export const LENS_WIDE = `<svg viewBox="0 0 80 56" class="lz-lensart" aria-hidden="true">
  <rect x="6" y="14" width="10" height="28" rx="2" class="lz-la-metal"/>
  <rect x="14" y="10" width="30" height="36" rx="4" class="lz-la-body"/>
  <g class="lz-la-grip">${[18, 22, 26, 30, 34, 38].map(x => `<rect x="${x}" y="10" width="2" height="36"/>`).join('')}</g>
  <path d="M44 8 h8 a20 20 0 0 1 0 40 h-8 z" class="lz-la-body"/>
  <path d="M52 12 a16 16 0 0 1 0 32" class="lz-la-glass"/>
  <path d="M55 18 a10 10 0 0 1 0 20" class="lz-la-shine"/>
  <rect x="14" y="24" width="30" height="2" class="lz-la-ring"/>
</svg>`;

/** A long white telephoto zoom with a tripod foot and hood. */
export const LENS_TELE = `<svg viewBox="0 0 120 56" class="lz-lensart" aria-hidden="true">
  <rect x="4" y="18" width="8" height="20" rx="2" class="lz-la-metal"/>
  <rect x="11" y="15" width="30" height="26" rx="3" class="lz-la-white"/>
  <rect x="40" y="13" width="34" height="30" rx="3" class="lz-la-white"/>
  <g class="lz-la-grip">${[44, 48, 52, 56, 60, 64].map(x => `<rect x="${x}" y="13" width="2" height="30"/>`).join('')}</g>
  <rect x="73" y="10" width="20" height="36" rx="3" class="lz-la-white"/>
  <rect x="92" y="7" width="22" height="42" rx="3" class="lz-la-body"/>
  <rect x="36" y="15" width="2" height="26" class="lz-la-ring"/>
  <path d="M24 41 v6 h14 v-6" class="lz-la-metal"/>
  <rect x="20" y="47" width="22" height="4" rx="1.5" class="lz-la-metal"/>
  <ellipse cx="113" cy="28" rx="2.5" ry="17" class="lz-la-glass"/>
</svg>`;
